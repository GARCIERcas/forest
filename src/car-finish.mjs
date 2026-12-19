// The GLB is shared and stays unchanged. Clear lacquer sits over pigmented,
// nonmetallic paint; the roughness contrast is deliberate, not a boosted red.
const finishes = [
  [/^01 /, {metalness:.035, roughness:.34, clearcoat:.88, clearcoatRoughness:.16}],
  [/^02 /, {metalness:.025, roughness:.48, clearcoat:.48, clearcoatRoughness:.24}],
  [/^03 /, {roughness:.43}],
  [/^06 /, {metalness:.81, roughness:.32}],
  [/^07 /, {metalness:.72, roughness:.41}],
  // The model has opaque windows and no cabin visible through the glass.
  // Keep the glass opaque, with sky highlights rather than blue body paint.
  [/^08 /, {metalness:0, roughness:.23, ior:1.50, specularIntensity:1, clearcoat:.31, clearcoatRoughness:.13}],
  [/^1[012] /, {roughness:.28, clearcoat:.52, clearcoatRoughness:.17}],
];

export function tuneCarFinish(root) {
  const tuned=new Set();
  root.traverse(node=>{
    if(!node.isMesh)return;
    for(const material of Array.isArray(node.material)?node.material:[node.material]){
      if(!material?.isMeshStandardMaterial||tuned.has(material))continue;
      tuned.add(material);
      const finish=finishes.find(([name])=>name.test(material.name));
      if(!finish)continue;
      for(const [key,value] of Object.entries(finish[1]))if(key in material)material[key]=value;
    }
  });
}
