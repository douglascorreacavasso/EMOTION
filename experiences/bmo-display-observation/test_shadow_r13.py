import unittest,numpy as np
from shadow_r13 import detector,templates,iou
class Shadow(unittest.TestCase):
 def setUp(self):
  self.im=np.zeros((80,100,3),np.uint8)
  self.good={'decision':'candidate','box':[20,20,30,24],'meta':{'n':2,'exterior':.7}}
  self.no={'decision':'abstain','top':None}
 def test_scope(self):
  with self.assertRaises(ValueError):detector(self.im,[],lambda x:self.good,lambda x,**k:self.good)
 def test_consensus(self):
  r=detector(self.im,[],lambda x:self.good,lambda x,**k:self.good,confirmed=True,subject='fictional-screen-only');self.assertEqual(r['decision'],'candidate');self.assertEqual(r['reason'],'R3 and R4 agree')
 def test_abstention(self):
  r=detector(self.im,[],lambda x:self.good,lambda x,**k:self.no,confirmed=True,subject='fictional-screen-only');self.assertEqual(r['decision'],'abstain')
 def test_no_template_on_blank(self):
  self.assertEqual(templates([(self.im,[20,20,30,24],'authorial')]),[])
 def test_iou(self):
  self.assertEqual(iou([1,2,10,20],[1,2,10,20]),1)
if __name__=='__main__':unittest.main()

