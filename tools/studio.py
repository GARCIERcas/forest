import bpy,json,math
from pathlib import Path
from mathutils import Vector
D=Path(__file__).parent
db=json.loads((D/'geometry.json').read_text())
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
s=bpy.context.scene
s.render.engine='CYCLES';s.cycles.samples=24;s.cycles.use_denoising=False
s.render.resolution_x=1600;s.render.resolution_y=904;s.render.resolution_percentage=100
s.view_settings.view_transform='AgX';s.world.use_nodes=True;s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.42,.51,.60,1)
s.world.node_tree.nodes.get('Background').inputs[1].default_value=.34
vmat=bpy.data.materials.new('Game vertex colours');vmat.use_nodes=True
nodes=vmat.node_tree.nodes;attr=nodes.new('ShaderNodeVertexColor');attr.layer_name='Pigment'
vmat.node_tree.links.new(attr.outputs['Color'],nodes.get('Principled BSDF').inputs['Base Color'])
nodes.get('Principled BSDF').inputs['Roughness'].default_value=.88
def mesh(name,g,loc,scale):
    vs=g['xyz'];rgb=g['color'];n=len(vs)//3
    verts=[(vs[i]*scale,-vs[i+2]*scale,vs[i+1]*scale) for i in range(0,len(vs),3)]
    data=bpy.data.meshes.new(name);data.from_pydata(verts,[],[(i,i+1,i+2) for i in range(0,n,3)]);data.update()
    colors=data.color_attributes.new(name='Pigment',type='FLOAT_COLOR',domain='POINT')
    rgba=[rgb[i+j] if j<3 else 1.0 for i in range(0,len(rgb),3) for j in range(4)]
    colors.data.foreach_set('color',rgba);data.materials.append(vmat)
    o=bpy.data.objects.new(name,data);o.location=loc;s.collection.objects.link(o);return o
def light(pos,energy,tint,size,aim):
    d=bpy.data.lights.new('Softbox','AREA');d.shape='DISK';d.energy=energy;d.color=tint;d.size=size
    o=bpy.data.objects.new('Softbox',d);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler()
def view(cam,aim,width):
    d=bpy.data.cameras.new('Studio');d.type='ORTHO';d.ortho_scale=width
    o=bpy.data.objects.new('Studio',d);s.collection.objects.link(o);o.location=cam;o.rotation_euler=(Vector(aim)-o.location).to_track_quat('-Z','Y').to_euler();s.camera=o
def floor():
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.045));m=bpy.data.materials.new('Taupe studio');m.diffuse_color=(.21,.171,.136,1);m.use_nodes=True
    b=m.node_tree.nodes.get('Principled BSDF');b.inputs['Base Color'].default_value=m.diffuse_color;b.inputs['Roughness'].default_value=.87;bpy.context.object.data.materials.append(m)
def clear():
    bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
def render(name):
    s.render.filepath=str(D/name);bpy.ops.render.render(write_still=True)
sizes=[3.9,3.8,4.35,5.25,4.82,4.45]
positions=[-6.55,-3.93,-1.31,1.31,3.93,6.55]
for i,t in enumerate(db['trees']):
    for j,g in enumerate(t['parts']):
        o=mesh(t['name']+(' / wood' if j==0 else ' / leaves'),g,(positions[i],(i%2)*.7,0),sizes[i]);o.rotation_euler.z=i*.25+.20
floor();view((.2,-28.,8.1),(0,0,2.50),17.5)
for p,e,c,w in [((-8,-7,11),5800,(1,.79,.60),7),((7,-9,5),2000,(.72,.84,1),10),((4,6,9),6300,(1,.69,.41),5)]:light(p,e,c,w,(0,0,2.5))
render('Botanical_Trees_raw.png')
clear()
for i,t in enumerate(db['plants']):
    for g in t['parts']:
        o=mesh(t['name'],g,((i%5-2)*1.3,1.32 if i>=5 else .02,0),1.0);o.rotation_euler.z=i*.53
for i,g in enumerate(db['rocks']):
    o=mesh('Alpine boulder '+str(i),g,((i-1.5)*1.35,-1.53,0),[.80,.84,.86,.69][i]);o.rotation_euler.z=.4+i*1.1
floor();view((0,-10,8.0),(0,0,.1),7.8)
for p,e,c,w in [((-5,-5,6),1580,(1,.81,.65),5),((6,1,5),1200,(.69,.81,1),4),((-.5,6,7),1750,(1,.78,.56),5)]:light(p,e,c,w,(0,0,.03))
render('Botanical_Understory_raw.png')
