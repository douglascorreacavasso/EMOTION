import unittest, numpy as np, cv2
from detector import analyze
class QA(unittest.TestCase):
 def fixture(self):
  a=np.full((240,320,3),(40,65,90),np.uint8)
  cv2.rectangle(a,(75,45),(245,195),(150,160,60),-1)
  cv2.rectangle(a,(96,70),(224,152),(220,250,208),-1)
  cv2.ellipse(a,(130,95),(3,7),0,0,360,(15,25,15),-1)
  cv2.ellipse(a,(190,95),(3,7),0,0,360,(15,25,15),-1)
  cv2.ellipse(a,(160,130),(14,4),0,0,360,(15,25,15),-1)
  return a
 def test_fictional(self):
  r=analyze(self.fixture(),confirmed=True,subject='fictional-screen-only')
  self.assertEqual(r['decision'],'candidate')
  self.assertGreaterEqual(r['meta']['n'],2)
 def test_absent(self):
  r=analyze(np.zeros((240,320,3),np.uint8),confirmed=True,subject='fictional-screen-only')
  self.assertEqual(r['decision'],'abstain')
 def test_duplicate_ambiguity(self):
  a=self.fixture();b=np.concatenate([a,a],axis=1);b=cv2.resize(b,(512,240));r=analyze(b,confirmed=True,subject='fictional-screen-only')
  self.assertEqual(r['decision'],'abstain')
 def test_scope(self):
  self.assertRaises(ValueError,analyze,self.fixture(),confirmed=True,subject='human')
  self.assertRaises(ValueError,analyze,self.fixture(),confirmed=False,subject='fictional-screen-only')
 def test_bounds(self):
  self.assertRaises(ValueError,analyze,np.zeros((513,100,3),np.uint8),confirmed=True,subject='fictional-screen-only')
if __name__=='__main__': unittest.main()
