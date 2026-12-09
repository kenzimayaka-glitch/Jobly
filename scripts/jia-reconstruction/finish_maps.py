"""Authored look-development inputs based on the actual partial photo atlas.
Not measured reflectance or normal capture. Preserve source base color exactly.
No invented filling of missing facial pixels; private workspace only.
"""
import json,pathlib,sys
import numpy as np
import cv2
from PIL import Image

def make_maps(rgb):
    if rgb.ndim!=3 or rgb.shape[2]!=3 or rgb.dtype!=np.uint8:raise ValueError("Expected RGB8 atlas")
    valid=np.max(rgb,axis=2)>0
    if not valid.any():raise ValueError("Empty atlas")
    # Restrict detail to the interior of observed/padded atlas; avoid black UV edges.
    inside=cv2.erode(valid.astype(np.uint8),np.ones((9,9),np.uint8)).astype(bool)
    y=cv2.cvtColor(rgb,cv2.COLOR_RGB2GRAY).astype(np.float32)/255
    low=cv2.GaussianBlur(y,(0,0),2.0)
    detail=np.clip(y-low,-.06,.06)*inside
    # Low-amplitude illustrative normal detail, not geometry inferred from shadows.
    dx=cv2.Sobel(detail,cv2.CV_32F,1,0,ksize=3)*.20
    dy=cv2.Sobel(detail,cv2.CV_32F,0,1,ksize=3)*.20
    normals=np.stack((-dx,dy,np.ones_like(dx)),axis=-1)
    normals/=np.linalg.norm(normals,axis=-1,keepdims=True)
    normal=np.rint((normals*.5+.5)*255).clip(0,255).astype(np.uint8)
    # Authored nonmetallic skin roughness. The small variation is a look-dev choice.
    rough=np.rint(np.clip(.62+detail*.45,.55,.69)*255).astype(np.uint8)
    return normal,rough

def skin_color(rgb,draft):
    faces=np.asarray(draft["triangles"],dtype=int);uv=np.asarray(draft["loopUV"],dtype=float)
    h,w=rgb.shape[:2];colors=[]
    for landmark in (50,101,205,280,330,425):
        for i,j in np.argwhere(faces==landmark):
            u,v=uv[i,j];x=int(round(u*(w-1)));y=int(round((1-v)*(h-1)))
            patch=rgb[max(0,y-3):y+4,max(0,x-3):x+4].reshape(-1,3)
            patch=patch[np.max(patch,axis=1)>0]
            if len(patch):colors.append(np.median(patch,axis=0))
    if not colors:raise ValueError("No cheek atlas samples")
    s=np.median(colors,axis=0)/255
    # glTF material factors are linear, whereas the source atlas is sRGB.
    return np.where(s<=.04045,s/12.92,((s+.055)/1.055)**2.4).tolist()

def main():
    root=pathlib.Path.cwd().resolve();out=pathlib.Path(sys.argv[1]).resolve()
    if out==root or root in out.parents or not out.is_dir():raise ValueError("Private only")
    with Image.open(out/"draft-face-color.png") as im:rgb=np.array(im.convert("RGB"))
    normal,rough=make_maps(rgb)
    Image.fromarray(normal).save(out/"face-authored-normal.png")
    Image.fromarray(rough).save(out/"face-authored-roughness.png")
    color=skin_color(rgb,json.loads((out/"draft.json").read_text()))
    (out/"lookdev-private.json").write_text(json.dumps({"skinLinear":color,"normalSource":"bounded_photo_microcontrast","roughnessSource":"authored_skin_lookdev","measuredPBR":False},allow_nan=False))
    print("JIA_LOOKDEV_MAPS "+json.dumps({"size":list(rgb.shape[:2]),"baseColorUnchanged":True,"normalAuthored":True,"roughnessAuthored":True,"measuredPBR":False}))
if __name__=="__main__":main()
