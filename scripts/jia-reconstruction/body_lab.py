"""Private upper-body rig laboratory using exact existing legacy components.
Not a release candidate: the source has inconsistent frames, no finger rig,
and flat materials. Do not attach the old face or export to public/.
"""
import bpy,sys,pathlib,json,hashlib,math
import numpy as np
from mathutils import Vector,Matrix
args=sys.argv[sys.argv.index("--")+1:]
if len(args)!=1:raise ValueError("Private directory required")
out=pathlib.Path(args[0]).resolve();root=pathlib.Path.cwd().resolve()
if out==root or root in out.parents:raise ValueError("Private only")
src=root/"public/jia/source/JIA_02_Character3D_Base.glb"
raw=src.read_bytes()
if hashlib.sha1(("blob "+str(len(raw))+"\0").encode()+raw).hexdigest()!="3cc0c76e00faa9526ce751ba26e134b41bdfe2ca":raise ValueError("Legacy source changed")
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(src))
objects={o.name:o for o in bpy.context.scene.objects if o.type=="MESH"}
required=("Torso","Shirt","ArmL_Upper","ArmL_Fore","ArmR_Upper","ArmR_Fore","HandL","HandR")
if not all(n in objects for n in required):raise ValueError("Missing legacy components")
# Freeze world-space vertices; source is Z-up inside glTF. Blender's importer
# converts glTF coordinates to (x,-z,y); undo that conversion for this lab.
def coords(o):
    return np.array([tuple(o.matrix_world@v.co) for v in o.data.vertices])
def rawcoords(o):
    a=coords(o)
    return np.column_stack((a[:,0],a[:,2],-a[:,1]))
def endpoints(a):
    center=a.mean(axis=0);_,_,vt=np.linalg.svd(a-center,full_matrices=False)
    direction=vt[0];projection=(a-center)@direction
    return [center+direction*projection.min(),center+direction*projection.max()]
pieces={}
source_meshes={};source_appearance={}
for n in required:
    o=objects[n];a=rawcoords(o)
    if not np.isfinite(a).all() or len(a)<3:raise ValueError("Invalid component "+n)
    pieces[n]=(a,[tuple(p.vertices) for p in o.data.polygons])
    # Copy the actual source mesh datablock, including material slots, UV and
    # polygon assignment, before removing legacy objects. No fake textures.
    source_meshes[n]=o.data.copy()
    source_appearance[n]={"materials":len([m for m in o.data.materials if m]),"uv":len(o.data.uv_layers)>0}
# Inventory all actual mesh components before removing legacy face and extras.
inventory={k:sum(1 for n in objects if n.startswith(prefix)) for k,prefix in [("hairCap","HairCap"),("braids","Braid_"),("glasses","Glasses"),("eyes","Eye"),("hands","Hand"),("arms","Arm")]}
for o in list(bpy.context.scene.objects):bpy.data.objects.remove(o,do_unlink=True)
# Separate lab skeleton, source segments placed by endpoint matching only.
# No claim of subject-calibrated proportions. Use raw legacy Z-up positions.
arm=bpy.data.armatures.new("JIA_LAB_BODY");rig=bpy.data.objects.new("JIA_LAB_BODY",arm);bpy.context.collection.objects.link(rig)
bpy.context.view_layer.objects.active=rig;rig.select_set(True)
bpy.ops.object.mode_set(mode="EDIT")
rootbone=arm.edit_bones.new("JIA_LAB_ROOT");rootbone.head=(0,0,1);rootbone.tail=(0,0,2)
assignment={"Torso":"JIA_LAB_ROOT","Shirt":"JIA_LAB_ROOT"}
for side in ("L","R"):
    upper="Arm"+side+"_Upper";fore="Arm"+side+"_Fore";hand="Hand"+side
    a,b=sorted(endpoints(pieces[upper][0]),key=lambda x:-x[2])
    ends=endpoints(pieces[fore][0]);near=min(ends,key=lambda x:np.linalg.norm(x-b));far=max(ends,key=lambda x:np.linalg.norm(x-b))
    delta=b-near;fa,ff=pieces[fore];pieces[fore]=(fa+delta,ff);wrist=far+delta
    ha,hf=pieces[hand];he=min(endpoints(ha),key=lambda x:np.linalg.norm(x-wrist));pieces[hand]=(ha+wrist-he,hf)
    shoulder=arm.edit_bones.new("JIA_SHOULDER_"+side);shoulder.head=a;shoulder.tail=b;shoulder.parent=rootbone
    elbow=arm.edit_bones.new("JIA_ELBOW_"+side);elbow.head=b;elbow.tail=wrist;elbow.parent=shoulder;elbow.use_connect=True
    handbone=arm.edit_bones.new("JIA_LAB_HAND_"+side);handbone.head=wrist;handbone.tail=wrist+(wrist-b)*.25;handbone.parent=elbow;handbone.use_connect=True
    assignment.update({upper:shoulder.name,fore:elbow.name,hand:handbone.name})
bpy.ops.object.mode_set(mode="OBJECT")
def uv_diagnostics(mesh):
    mesh.calc_loop_triangles()
    layer=mesh.uv_layers.active
    if layer is None:raise ValueError("UV missing "+mesh.name)
    values=np.array([tuple(x.uv) for x in layer.data])
    if not np.isfinite(values).all() or values.min() < -1e-5 or values.max() > 1.+1e-5:raise ValueError("Invalid UV range "+mesh.name)
    triangles=np.array([tuple(t.loops) for t in mesh.loop_triangles],dtype=int)
    a,b,c=values[triangles].transpose(1,0,2)
    d=b-a;e=c-a
    areas=np.abs(d[:,0]*e[:,1]-d[:,1]*e[:,0])*.5
    if not len(areas) or np.any(areas<=1e-12):raise ValueError("Collapsed UV triangle "+mesh.name)
    return {"triangles":int(len(areas)),"minTriangleArea":float(areas.min()),"inUnitSquare":True}
def unwrap_missing(obj):
    if obj.data.uv_layers:return False
    bpy.ops.object.select_all(action="DESELECT")
    obj.select_set(True);bpy.context.view_layer.objects.active=obj
    bpy.ops.object.mode_set(mode="EDIT")
    try:
        bpy.ops.mesh.select_all(action="SELECT")
        bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=.02)
    finally:
        bpy.ops.object.mode_set(mode="OBJECT")
    return True
def hand_cross_sections(mesh):
    # Distal graph components at several relative distances from the wrist.
    # PCA is a heuristic; no component is labeled an anatomical finger.
    import heapq
    v=np.array([tuple(x.co) for x in mesh.vertices])
    center=v.mean(axis=0);_,_,vt=np.linalg.svd(v-center,full_matrices=False)
    axis=vt[0];p=(v-center)@axis
    # Report both axial ends, avoiding an unsupported wrist orientation.
    adjacency=[[] for _ in v]
    for edge in mesh.edges:
        a,b=edge.vertices;d=float(np.linalg.norm(v[a]-v[b]))
        adjacency[a].append((b,d));adjacency[b].append((a,d))
    def from_end(seed):
        distance=np.full(len(v),np.inf);distance[seed]=0.;q=[(0.,seed)]
        while q:
            d,i=heapq.heappop(q)
            if d>distance[i]:continue
            for j,w in adjacency[i]:
                if d+w<distance[j]:distance[j]=d+w;heapq.heappush(q,(d+w,j))
        if not np.isfinite(distance).all() or distance.max()<=0:raise ValueError("Disconnected hand")
        results=[]
        for level in (.55,.65,.75,.85):
            active=set(np.flatnonzero(distance>=level*distance.max()).tolist());sizes=[]
            while active:
                i=active.pop();stack=[i];size=1
                while stack:
                    for j,_ in adjacency[stack.pop()]:
                        if j in active:active.remove(j);stack.append(j);size+=1
                sizes.append(size)
            results.append({"relativeDistance":level,"componentSizes":sorted(sizes,reverse=True)})
        return results
    return {"axisEndA":from_end(int(np.argmin(p))),"axisEndB":from_end(int(np.argmax(p))),"anatomicalLabelsConfirmed":False}
def topology_inventory(mesh):
    # Connected components and boundary edges alone cannot establish digits.
    parent=list(range(len(mesh.vertices)))
    def find(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]];i=parent[i]
        return i
    for edge in mesh.edges:
        a,b=edge.vertices;parent[find(a)]=find(b)
    use={}
    for poly in mesh.polygons:
        for a,b in poly.edge_keys:
            k=tuple(sorted((a,b)));use[k]=use.get(k,0)+1
    return {"vertices":len(mesh.vertices),"faces":len(mesh.polygons),"connectedComponents":len({find(i) for i in range(len(parent))}),"boundaryEdges":sum(v==1 for v in use.values()),"nonManifoldEdges":sum(v>2 for v in use.values())}
parts={};uv_pre={};hand_topology={}
for n,(v,f) in pieces.items():
    mesh=source_meshes[n];mesh.name="LAB_"+n
    if len(mesh.vertices)!=len(v):raise ValueError("Source vertex count changed "+n)
    for vertex,position in zip(mesh.vertices,v):vertex.co=Vector(position)
    mesh.update()
    o=bpy.data.objects.new("LAB_"+n,mesh);bpy.context.collection.objects.link(o);o.parent=rig
    group=o.vertex_groups.new(name=assignment[n]);group.add(list(range(len(v))),1.,"REPLACE")
    mod=o.modifiers.new("LabSkin","ARMATURE");mod.object=rig;parts[n]=o
    generated=unwrap_missing(o)
    uv_pre[n]={"generated":generated,**uv_diagnostics(mesh)}
    if n.startswith("Hand"):hand_topology[n]={**topology_inventory(mesh),"distalBranches":hand_cross_sections(mesh)}
def evaluated(o):
    dg=bpy.context.evaluated_depsgraph_get();e=o.evaluated_get(dg)
    return np.array([tuple(e.matrix_world@v.co) for v in e.data.vertices])
before={n:evaluated(o) for n,o in parts.items()}
motions={}
for side in ("L","R"):
    bone=rig.pose.bones["JIA_ELBOW_"+side];bone.rotation_mode="XYZ";bone.rotation_euler.x=math.radians(30)
    bpy.context.view_layer.update()
    hand="Hand"+side;opposite="Hand"+("R" if side=="L" else "L")
    change=float(np.max(np.linalg.norm(evaluated(parts[hand])-before[hand],axis=1)))
    drift=float(np.max(np.linalg.norm(evaluated(parts[opposite])-before[opposite],axis=1)))
    if not change>1e-3 or drift>1e-6:raise ValueError("Rig isolation failure "+side)
    motions[side]={"handMoves":True,"oppositeHandFixed":True}
    bone.rotation_euler.x=0.;bpy.context.view_layer.update()
bpy.ops.object.select_all(action="DESELECT")
rig.select_set(True)
for o in parts.values():o.select_set(True)
bpy.context.view_layer.objects.active=rig
bpy.ops.export_scene.gltf(filepath=str(out/"jia-body-lab.glb"),export_format="GLB",use_selection=True,export_texcoords=True)
# Independent round trip on the actual serialized GLB, not the pre-export rig.
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out/"jia-body-lab.glb"))
rigs=[o for o in bpy.context.scene.objects if o.type=="ARMATURE"]
if len(rigs)!=1:raise ValueError("Unexpected reimport armature count")
rig=rigs[0]
if len(rig.data.bones)!=7:raise ValueError("Missing exported joints")
parts={};appearance_roundtrip={}
for n in required:
    o=bpy.data.objects.get("LAB_"+n)
    if o is None or o.type!="MESH":raise ValueError("Missing exported mesh "+n)
    if not any(m.type=="ARMATURE" and m.object==rig for m in o.modifiers):raise ValueError("Missing exported skin "+n)
    group=o.vertex_groups.get(assignment[n])
    if group is None or any(not any(w.group==group.index and w.weight>.99 for w in vertex.groups) for vertex in o.data.vertices):raise ValueError("Missing exported rigid weights "+n)
    expected=source_appearance[n]
    materials=len([m for m in o.data.materials if m])
    uv=len(o.data.uv_layers)>0
    if materials<expected["materials"] or (expected["uv"] and not uv):raise ValueError("Source appearance lost "+n)
    uv_post=uv_diagnostics(o.data)
    if uv_post["triangles"]!=uv_pre[n]["triangles"]:raise ValueError("UV triangle count changed "+n)
    appearance_roundtrip[n]={"sourceMaterials":expected["materials"],"exportedMaterials":materials,"sourceUV":expected["uv"],"exportedUV":uv,"generatedUV":uv_pre[n]["generated"],"uvCheck":uv_post}
    parts[n]=o
before={n:evaluated(o) for n,o in parts.items()}
roundtrip={}
for side in ("L","R"):
    opposite="Hand"+("R" if side=="L" else "L")
    hand="Hand"+side
    for role in ("SHOULDER","ELBOW","LAB_HAND"):
        bone=rig.pose.bones["JIA_"+role+"_"+side]
        bone.rotation_mode="XYZ";bone.rotation_euler.x=math.radians(30)
        bpy.context.view_layer.update()
        change=float(np.max(np.linalg.norm(evaluated(parts[hand])-before[hand],axis=1)))
        drift=float(np.max(np.linalg.norm(evaluated(parts[opposite])-before[opposite],axis=1)))
        if not np.isfinite([change,drift]).all() or change<=1e-3 or drift>1e-6:raise ValueError("Exported rig isolation failure "+role+side)
        roundtrip[role+"_"+side]={"handMoves":True,"oppositeHandFixed":True}
        bone.rotation_euler.x=0.;bpy.context.view_layer.update()
report={"handTopology":hand_topology,"sourceAppearanceRoundtrip":appearance_roundtrip,"roundtripSkinVerified":True,"roundtripMotion":roundtrip,"status":"UNQUALIFIED_LEGACY_BODY_LAB","sourceParts":len(parts),"jointCount":len(rig.data.bones),"inventory":inventory,"motionIsolation":motions,"faceSubstitution":False,"fingerRig":False,"appearanceQualified":False,"visualReview":False,"releaseReady":False}
print("JIA_BODY_LAB "+json.dumps(report,allow_nan=False))
