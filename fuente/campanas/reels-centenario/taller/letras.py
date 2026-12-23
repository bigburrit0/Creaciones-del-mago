# el mejorador de resolución inventa trazos en el «MONTEVIDEO · 1930» de la base: ahí se deja la imagen original
import cv2,numpy as np,sys
a=cv2.imread(sys.argv[1]);b=cv2.imread('B.jpg');H,W=b.shape[:2];o=cv2.resize(a,(W,H),interpolation=cv2.INTER_CUBIC);o=np.clip(o.astype('f4')*1.6-cv2.GaussianBlur(o,(0,0),2.2).astype('f4')*.6,0,255)
k=W/1600;m=np.zeros((H,W),'f4');p=np.array([[330,820],[600,850],[596,882],[640,885],[720,872],[990,872],[990,962],[880,972],[700,956],[540,930],[330,880]],'f4')*k;cv2.fillPoly(m,[p.astype('i4')],1.)
s=cv2.resize(a,(W,H)).astype(int);m*=(abs(s[...,0]-s[...,2])<22);m=cv2.GaussianBlur(cv2.erode(m,np.ones((5,5))),(0,0),2.5)[...,None];cv2.imwrite('B.jpg',np.clip(b*(1-m)+o*m,0,255).astype('u1'),[1,96])
