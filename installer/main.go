//go:build windows && amd64

package main

import (
	"archive/zip"
	"bytes"
	"context"
	"crypto/sha256"
	_ "embed"
	"encoding/binary"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"os/exec"
	"path/filepath"
	"runtime"
	"strings"
	"syscall"
	"time"
	"unsafe"
)

const version = "1.0.1"
const electronVersion = "45.6.1"
const archiveName = "electron-v" + electronVersion + "-win32-x64.zip"
const base = "https://github.com/electron/electron/releases/download/v" + electronVersion + "/"

//go:embed payload.zip
var payload []byte

//go:embed icon.ico
var icon []byte

//go:embed runtime.zip
var bundledRuntime []byte

//go:embed runtime.sha256
var bundledChecksum string

var user32 = syscall.NewLazyDLL("user32.dll")
var kernel32 = syscall.NewLazyDLL("kernel32.dll")
var messageBox = user32.NewProc("MessageBoxW")
var setText = user32.NewProc("SetWindowTextW")
var createWindow = user32.NewProc("CreateWindowExW")
var defWindow = user32.NewProc("DefWindowProcW")
var registerClass = user32.NewProc("RegisterClassExW")
var loadIcon = user32.NewProc("LoadIconW")
var loadCursor = user32.NewProc("LoadCursorW")
var destroyWindow = user32.NewProc("DestroyWindow")
var postThread = user32.NewProc("PostThreadMessageW")
var getMessage = user32.NewProc("GetMessageW")
var translateMessage = user32.NewProc("TranslateMessage")
var dispatchMessage = user32.NewProc("DispatchMessageW")
var getThread = kernel32.NewProc("GetCurrentThreadId")
var getModule = kernel32.NewProc("GetModuleHandleW")
var label uintptr
var silent bool

func u16(s string) *uint16 { p, _ := syscall.UTF16PtrFromString(s); return p }
func ptr(s string) uintptr { return uintptr(unsafe.Pointer(u16(s))) }
func msg(title, body string, flags uintptr) uintptr {
	if silent {
		return 6
	}
	r, _, _ := messageBox.Call(0, ptr(body), ptr(title), flags)
	return r
}
func logLine(t string) {
	if label != 0 {
		setText.Call(label, ptr(t))
	}
	if silent {
		fmt.Fprintln(os.Stdout, t)
	}
}
func has(s string) bool {
	for _, a := range os.Args[1:] {
		if a == s {
			return true
		}
	}
	return false
}

type wndclass struct {
	Size, Style                        uint32
	Proc                               uintptr
	ClsExtra, WndExtra                 int32
	Instance, Icon, Cursor, Background uintptr
	MenuName, ClassName                *uint16
	SmallIcon                          uintptr
}
type point struct{ X, Y int32 }
type message struct {
	Hwnd           uintptr
	Message        uint32
	WParam, LParam uintptr
	Time           uint32
	Pt             point
	Private        uint32
}

func runWithProgress(work func() error) error {
	if silent {
		return work()
	}
	runtime.LockOSThread()
	defer runtime.UnlockOSThread()
	hinst, _, _ := getModule.Call(0)
	ico, _, _ := loadIcon.Call(hinst, 1)
	cur, _, _ := loadCursor.Call(0, 32512)
	proc := syscall.NewCallback(func(hwnd uintptr, m uint32, w, l uintptr) uintptr {
		if m == 0x10 {
			return 0
		}
		v, _, _ := defWindow.Call(hwnd, uintptr(m), w, l)
		return v
	})
	cname := u16("EmotionInstallerProgress")
	wc := wndclass{Proc: proc, Instance: hinst, Icon: ico, Cursor: cur, Background: 6, ClassName: cname, SmallIcon: ico}
	wc.Size = uint32(unsafe.Sizeof(wc))
	registerClass.Call(uintptr(unsafe.Pointer(&wc)))
	hwnd, _, _ := createWindow.Call(0, uintptr(unsafe.Pointer(cname)), ptr("EMOTION — Instalação"), 0x10C00000, 0x80000000, 0x80000000, 550, 180, 0, 0, hinst, 0)
	if hwnd == 0 {
		return work()
	}
	label, _, _ = createWindow.Call(0, ptr("STATIC"), ptr("Preparando a instalação do EMOTION..."), 0x50000000, 24, 24, 490, 105, hwnd, 0, hinst, 0)
	thread, _, _ := getThread.Call()
	done := make(chan error, 1)
	go func() { err := work(); done <- err; postThread.Call(thread, 0x0012, 0, 0) }()
	var m message
	for {
		r, _, _ := getMessage.Call(uintptr(unsafe.Pointer(&m)), 0, 0, 0)
		if int32(r) <= 0 {
			break
		}
		translateMessage.Call(uintptr(unsafe.Pointer(&m)))
		dispatchMessage.Call(uintptr(unsafe.Pointer(&m)))
	}
	err := <-done
	label = 0
	destroyWindow.Call(hwnd)
	return err
}
func safeExtract(data io.ReaderAt, size int64, dest string) error {
	z, err := zip.NewReader(data, size)
	if err != nil {
		return err
	}
	if len(z.File) > 10000 {
		return errors.New("Arquivo ZIP com quantidade inesperada de entradas")
	}
	var total uint64
	for _, f := range z.File {
		n := strings.ReplaceAll(f.Name, "\\", "/")
		if strings.HasPrefix(n, "/") || strings.Contains(n, ":") || strings.ContainsRune(n, 0) {
			return fmt.Errorf("Caminho não permitido: %s", n)
		}
		for _, x := range strings.Split(n, "/") {
			if x == ".." || x == "." {
				return errors.New("Caminho inseguro no ZIP")
			}
		}
		if f.Mode()&os.ModeSymlink != 0 {
			return errors.New("Links simbólicos não permitidos")
		}
		total += f.UncompressedSize64
		if total > 3<<30 {
			return errors.New("Pacote descompactado muito grande")
		}
		target := filepath.Join(dest, filepath.FromSlash(n))
		rel, e := filepath.Rel(dest, target)
		if e != nil || rel == ".." || strings.HasPrefix(rel, ".."+string(os.PathSeparator)) {
			return errors.New("Caminho fora do destino")
		}
		if f.FileInfo().IsDir() {
			if e = os.MkdirAll(target, 0755); e != nil {
				return e
			}
			continue
		}
		if e = os.MkdirAll(filepath.Dir(target), 0755); e != nil {
			return e
		}
		src, e := f.Open()
		if e != nil {
			return e
		}
		out, e := os.OpenFile(target, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0644)
		if e != nil {
			src.Close()
			return e
		}
		written, e := io.Copy(out, io.LimitReader(src, int64(f.UncompressedSize64)+1))
		ce := out.Close()
		src.Close()
		if e != nil {
			return e
		}
		if ce != nil {
			return ce
		}
		if written != int64(f.UncompressedSize64) {
			return errors.New("Entrada ZIP com tamanho incorreto")
		}
	}
	return nil
}
func fetch(ctx context.Context, url string, w io.Writer, limit int64, progress func(int64)) error {
	client := &http.Client{Timeout: 30 * time.Minute, CheckRedirect: func(r *http.Request, via []*http.Request) error {
		if len(via) > 10 || r.URL.Scheme != "https" || !(r.URL.Hostname() == "github.com" || strings.HasSuffix(r.URL.Hostname(), ".githubusercontent.com")) {
			return errors.New("Redirecionamento não autorizado")
		}
		return nil
	}}
	req, e := http.NewRequestWithContext(ctx, "GET", url, nil)
	if e != nil {
		return e
	}
	req.Header.Set("User-Agent", "EMOTION-Installer/"+version)
	resp, e := client.Do(req)
	if e != nil {
		return e
	}
	defer resp.Body.Close()
	if resp.StatusCode != 200 {
		return fmt.Errorf("Download oficial: HTTP %d", resp.StatusCode)
	}
	if resp.ContentLength > limit {
		return errors.New("Arquivo excede o limite de download")
	}
	buf := make([]byte, 1<<17)
	var n int64
	last := time.Now()
	for {
		count, err := resp.Body.Read(buf)
		if count > 0 {
			n += int64(count)
			if n > limit {
				return errors.New("Download excedeu o limite")
			}
			if _, e = w.Write(buf[:count]); e != nil {
				return e
			}
			if progress != nil && time.Since(last) > time.Second {
				progress(n)
				last = time.Now()
			}
		}
		if err == io.EOF {
			return nil
		}
		if err != nil {
			return err
		}
	}
}
func findChecksum(text string) (string, error) {
	for _, line := range strings.Split(text, "\n") {
		f := strings.Fields(line)
		if len(f) == 2 && strings.TrimPrefix(f[1], "*") == archiveName && len(f[0]) == 64 {
			if _, e := hex.DecodeString(f[0]); e == nil {
				return strings.ToLower(f[0]), nil
			}
		}
	}
	return "", errors.New("Checksum oficial não localizado")
}
func runtimeArchive(tmp string) (*os.File, error) {
	file := filepath.Join(tmp, "electron-runtime.zip")
	f, e := os.OpenFile(file, os.O_CREATE|os.O_EXCL|os.O_RDWR, 0600)
	if e != nil {
		return nil, e
	}
	ok := false
	defer func() {
		if !ok {
			f.Close()
		}
	}()
	h := sha256.New()
	w := io.MultiWriter(f, h)
	var expected string
	if len(bundledRuntime) > 0 {
		expected = strings.ToLower(strings.TrimSpace(bundledChecksum))
		if len(expected) != 64 {
			return nil, errors.New("Checksum do runtime incorporado ausente")
		}
		if _, e = w.Write(bundledRuntime); e != nil {
			return nil, e
		}
	} else {
		ctx, cancel := context.WithTimeout(context.Background(), 35*time.Minute)
		defer cancel()
		var sums bytes.Buffer
		logLine("Verificando a versão oficial do runtime Electron...")
		if e = fetch(ctx, base+"SHASUMS256.txt", &sums, 2<<20, nil); e != nil {
			return nil, e
		}
		expected, e = findChecksum(sums.String())
		if e != nil {
			return nil, e
		}
		logLine("Baixando o runtime oficial. A primeira instalação requer internet.")
		if e = fetch(ctx, base+archiveName, w, 500<<20, func(n int64) {
			logLine(fmt.Sprintf("Baixando Electron oficial: %.1f MB\nAguarde a conclusão da instalação.", float64(n)/(1024*1024)))
		}); e != nil {
			return nil, e
		}
	}
	if hex.EncodeToString(h.Sum(nil)) != expected {
		return nil, errors.New("SHA-256 não corresponde ao checksum oficial; instalação cancelada")
	}
	if e = f.Sync(); e != nil {
		return nil, e
	}
	if _, e = f.Seek(0, io.SeekStart); e != nil {
		return nil, e
	}
	ok = true
	return f, nil
}
func parseICO() ([][]byte, []byte, error) {
	if len(icon) < 6 {
		return nil, nil, errors.New("Ícone inválido")
	}
	n := int(binary.LittleEndian.Uint16(icon[4:6]))
	if n < 1 || n > 64 || len(icon) < 6+n*16 {
		return nil, nil, errors.New("Ícone inválido")
	}
	group := append([]byte{}, icon[:6]...)
	imgs := make([][]byte, n)
	for i := 0; i < n; i++ {
		entry := icon[6+i*16 : 22+i*16]
		size := int(binary.LittleEndian.Uint32(entry[8:12]))
		off := int(binary.LittleEndian.Uint32(entry[12:16]))
		if size <= 0 || off < 0 || off > len(icon)-size {
			return nil, nil, errors.New("Ícone truncado")
		}
		imgs[i] = icon[off : off+size]
		group = append(group, entry[:12]...)
		group = binary.LittleEndian.AppendUint16(group, uint16(31000+i))
	}
	return imgs, group, nil
}

// Update the actual installed Windows executable's icon group resources, keeping other resources.
func patchIcon(exe string) error {
	imgs, group, e := parseICO()
	if e != nil {
		return e
	}
	load := kernel32.NewProc("LoadLibraryExW")
	free := kernel32.NewProc("FreeLibrary")
	enumNames := kernel32.NewProc("EnumResourceNamesW")
	enumLang := kernel32.NewProc("EnumResourceLanguagesW")
	begin := kernel32.NewProc("BeginUpdateResourceW")
	update := kernel32.NewProc("UpdateResourceW")
	end := kernel32.NewProc("EndUpdateResourceW")
	type target struct {
		id   uintptr
		name string
		lang uint16
	}
	var targets []target
	lib, _, _ := load.Call(ptr(exe), 0, 0x22)
	if lib != 0 {
		cb := syscall.NewCallback(func(mod, typ, name, lp uintptr) uintptr {
			t := target{id: name, lang: 1033}
			if name > 65535 {
				t.id = 0
				v := (*[32768]uint16)(unsafe.Pointer(name))
				n := 0
				for n < len(v) && v[n] != 0 {
					n++
				}
				t.name = syscall.UTF16ToString(v[:n])
			}
			found := false
			lc := syscall.NewCallback(func(_mod, _type, _name uintptr, lang uint16, _lp uintptr) uintptr {
				a := t
				a.lang = lang
				targets = append(targets, a)
				found = true
				return 1
			})
			enumLang.Call(mod, typ, name, lc, 0)
			if !found {
				targets = append(targets, t)
			}
			return 1
		})
		enumNames.Call(lib, 14, cb, 0)
		free.Call(lib)
	}
	if len(targets) == 0 {
		targets = append(targets, target{id: 1, lang: 1033})
	}
	h, _, err := begin.Call(ptr(exe), 0)
	if h == 0 {
		return fmt.Errorf("Não foi possível atualizar o ícone: %v", err)
	}
	committed := false
	defer func() {
		if !committed {
			end.Call(h, 1)
		}
	}()
	langs := map[uint16]bool{}
	put := func(typ, name uintptr, lang uint16, data []byte) error {
		r, _, e := update.Call(h, typ, name, uintptr(lang), uintptr(unsafe.Pointer(&data[0])), uintptr(len(data)))
		runtime.KeepAlive(data)
		if r == 0 {
			return fmt.Errorf("Falha no recurso de ícone: %v", e)
		}
		return nil
	}
	for _, t := range targets {
		if !langs[t.lang] {
			for i, data := range imgs {
				if e = put(3, uintptr(31000+i), t.lang, data); e != nil {
					return e
				}
			}
			langs[t.lang] = true
		}
		name := t.id
		if t.name != "" {
			name = ptr(t.name)
		}
		if e = put(14, name, t.lang, group); e != nil {
			return e
		}
	}
	r, _, e2 := end.Call(h, 0)
	committed = true
	if r == 0 {
		return fmt.Errorf("Falha ao gravar o ícone: %v", e2)
	}
	return nil
}
func installedPath(root string) string { return filepath.Join(root, "app-"+version, "EMOTION.exe") }
func validInstall(root string) bool {
	base := filepath.Dir(installedPath(root))
	for _, f := range []string{"EMOTION.exe", "resources/app/main.cjs", "resources/app/web/lcd.html", "resources/app/EMOTION.ico", ".emotion-installed"} {
		i, e := os.Stat(filepath.Join(base, filepath.FromSlash(f)))
		if e != nil || i.IsDir() {
			return false
		}
	}
	return true
}
func install(root string, desktopShortcut bool) error {
	if validInstall(root) {
		logLine("EMOTION já está instalado.")
		return shortcuts(root, desktopShortcut)
	}
	if e := os.MkdirAll(root, 0755); e != nil {
		return e
	}
	lock := filepath.Join(root, ".install.lock")
	lf, e := os.OpenFile(lock, os.O_CREATE|os.O_EXCL|os.O_WRONLY, 0600)
	if e != nil {
		return errors.New("Outra instalação está em andamento. Se houve uma interrupção, remova .install.lock na pasta EMOTION após confirmar que não há instalador ativo")
	}
	lf.Close()
	defer os.Remove(lock)
	stage, e := os.MkdirTemp(root, "install-")
	if e != nil {
		return e
	}
	defer os.RemoveAll(stage)
	r, e := runtimeArchive(stage)
	if e != nil {
		return e
	}
	info, e := r.Stat()
	if e != nil {
		r.Close()
		return e
	}
	appdir := filepath.Join(stage, "app")
	if e = os.MkdirAll(appdir, 0755); e != nil {
		r.Close()
		return e
	}
	logLine("Extraindo as bibliotecas do aplicativo...")
	e = safeExtract(r, info.Size(), appdir)
	r.Close()
	if e != nil {
		return e
	}
	target := filepath.Join(appdir, "EMOTION.exe")
	if e = os.Rename(filepath.Join(appdir, "electron.exe"), target); e != nil {
		return e
	}
	if e = os.Remove(filepath.Join(appdir, "resources", "default_app.asar")); e != nil && !os.IsNotExist(e) {
		return e
	}
	logLine("Instalando os motores, catálogos e identidade visual...")
	if e = safeExtract(bytes.NewReader(payload), int64(len(payload)), filepath.Join(appdir, "resources", "app")); e != nil {
		return e
	}
	if e = patchIcon(target); e != nil {
		return e
	}
	if e = os.WriteFile(filepath.Join(appdir, ".emotion-installed"), []byte(version), 0644); e != nil {
		return e
	}
	dest := filepath.Dir(installedPath(root))
	if _, e = os.Stat(dest); e == nil {
		return errors.New("Instalação incompleta já existe. Renomeie a pasta app-" + version + " antes de tentar novamente, preservando seus dados")
	}
	if e = os.Rename(appdir, dest); e != nil {
		return e
	}
	return shortcuts(root, desktopShortcut)
}
func shortcuts(root string, desktopShortcut bool) error {
	logLine("Criando o atalho do menu Iniciar...")
	target := installedPath(root)
	command := `$ErrorActionPreference='Stop'; $w=New-Object -ComObject WScript.Shell; $paths=@([IO.Path]::Combine([Environment]::GetFolderPath('Programs'),'EMOTION.lnk')); if($env:EMOTION_DESKTOP_SHORTCUT -eq '1'){$paths+= [IO.Path]::Combine([Environment]::GetFolderPath('DesktopDirectory'),'EMOTION.lnk')}; foreach($p in $paths){$s=$w.CreateShortcut($p);$s.TargetPath=$env:EMOTION_EXE;$s.IconLocation=$env:EMOTION_EXE+',0';$s.WorkingDirectory=[IO.Path]::GetDirectoryName($env:EMOTION_EXE);$s.Description='EMOTION - Estúdio digital';$s.Save()}`
	cmd := exec.Command("powershell.exe", "-NoProfile", "-NonInteractive", "-Command", command)
	cmd.SysProcAttr = &syscall.SysProcAttr{HideWindow: true}
	cmd.Env = append(os.Environ(), "EMOTION_EXE="+target, fmt.Sprintf("EMOTION_DESKTOP_SHORTCUT=%d", map[bool]int{true: 1, false: 0}[desktopShortcut]))
	if out, e := cmd.CombinedOutput(); e != nil {
		return fmt.Errorf("Aplicativo instalado, mas não foi possível criar atalhos: %v %s", e, string(out))
	}
	return nil
}
func main() {
	silent = has("--silent")
	dir := os.Getenv("LOCALAPPDATA")
	if dir == "" {
		msg("EMOTION", "LOCALAPPDATA não encontrado.", 0x10)
		os.Exit(1)
	}
	root := filepath.Join(dir, "EMOTION")
	if has("--print-path") {
		fmt.Println(installedPath(root))
		return
	}
	if has("--launch") && validInstall(root) {
		cmd := exec.Command(installedPath(root))
		cmd.Dir = filepath.Dir(installedPath(root))
		if e := cmd.Start(); e != nil {
			msg("EMOTION", e.Error(), 0x10)
			os.Exit(1)
		}
		return
	}
	if !silent && msg("Instalar EMOTION", "O EMOTION será instalado para seu usuário, sem abrir navegador externo.\n\n"+map[bool]string{true: "Este instalador já inclui o runtime.", false: "Na primeira instalação será baixado o runtime oficial Electron e verificado o SHA-256. É necessária internet."}[len(bundledRuntime) > 0]+"\n\nContinuar?", 0x24) != 6 {
		return
	}
	desktopShortcut := !silent && msg("Atalho do EMOTION", "Criar também um atalho na área de trabalho?", 0x24) == 6
	if e := runWithProgress(func() error { return install(root, desktopShortcut) }); e != nil {
		if silent {
			fmt.Fprintln(os.Stderr, e)
		} else {
			msg("Falha na instalação", e.Error()+"\nNenhum navegador externo será aberto.", 0x10)
		}
		os.Exit(1)
	}
	if has("--install-only") {
		return
	}
	cmd := exec.Command(installedPath(root))
	cmd.Dir = filepath.Dir(installedPath(root))
	if e := cmd.Start(); e != nil {
		msg("EMOTION", e.Error(), 0x10)
		os.Exit(1)
	}
}
