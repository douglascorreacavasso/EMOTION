import json, sys, threading, unittest, urllib.request, urllib.error, subprocess, time
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
import server
class TestRelay(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s=server.make_server(port=0);cls.thread=threading.Thread(target=cls.s.serve_forever,daemon=True);cls.thread.start();cls.url='http://127.0.0.1:'+str(cls.s.server_port);cls.token=cls.s.relay.token
        cls.frame=json.loads(subprocess.check_output(['node','-e',"console.log(require('./app/integration').frame('a'.repeat(32),0,require('./app/lcd').recipe('alegria')))"],cwd=server.ROOT))
    @classmethod
    def tearDownClass(cls):cls.s.shutdown();cls.s.server_close();cls.thread.join()
    def req(self,path,body=None,token=None):
        headers={'Authorization':'Bearer '+token} if token is not None else {}
        r=urllib.request.Request(self.url+path,data=json.dumps(body).encode() if body is not None else None,headers=headers)
        try:
            with urllib.request.urlopen(r,timeout=5) as resp:return resp.status,resp.read()
        except urllib.error.HTTPError as e:return e.code,e.read()
    def test_static_and_private(self):
        self.assertEqual(self.req('/network.html')[0],200);self.assertEqual(self.req('/app/network-ui.js')[0],200);self.assertEqual(self.req('/server.py')[0],404);self.assertEqual(self.req('/../server.py')[0],404)
    def test_relay(self):
        t=self.token;f=self.frame
        self.assertEqual(self.req('/api/frame')[0],401);self.assertEqual(self.req('/api/frame',f,'wrong')[0],401)
        self.assertEqual(self.req('/api/frame',f,t)[0],200);self.assertEqual(json.loads(self.req('/api/frame',token=t)[1])['message'],f)
        self.assertEqual(self.req('/api/frame',f,t)[0],422);bad={**f,'sequence':1,'payload':{**f['payload'],'width':5000}};self.assertEqual(self.req('/api/frame',bad,t)[0],422)
        self.assertEqual(self.req('/api/frame',{**f,'sequence':1,'type':'stop','payload':None},t)[0],200);self.assertEqual(json.loads(self.req('/api/frame',token=t)[1])['message']['type'],'stop')
        with self.s.relay.lock:self.s.relay.until=time.monotonic()-1
        self.assertIsNone(json.loads(self.req('/api/frame',token=t)[1])['message'])
    def test_oversize(self):self.assertEqual(self.req('/api/frame',{'x':'x'*70000},self.token)[0],413)
if __name__=='__main__':unittest.main(verbosity=2)
