
"""R4 is an optional candidate, not a promoted model. Preserve validated R3 behavior with explicit fallback."""
from detector import analyze as r3
from detector_r4 import analyze as r4
from anchor_tracking import track
def analyze(frame,*,confirmed=False,subject=None,anchor=None):
 old=r3(frame,confirmed=confirmed,subject=subject)
 new=r4(frame,confirmed=confirmed,subject=subject,anchor=anchor)
 # Default selection remains R3 until independent real holdout passes. New detector recorded separately.
 result=dict(old)
 result.update({'active':'r3','shadow':new,'automaticTraining':False,'humanReviewRequired':True,'applied':False})
 return result

