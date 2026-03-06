import * as THREE from "https://unpkg.com/three@0.158.0/build/three.module.js";

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
75,
window.innerWidth/window.innerHeight,
0.1,
1000
);

const renderer = new THREE.WebGLRenderer({antialias:true});
renderer.setSize(window.innerWidth,window.innerHeight);
document.body.appendChild(renderer.domElement);

camera.position.z = 8;

function createWave(color,yOffset){

const geometry = new THREE.PlaneGeometry(20,6,200,10);

const material = new THREE.MeshBasicMaterial({
color:color,
transparent:true,
opacity:0.8,
side:THREE.DoubleSide
});

const mesh = new THREE.Mesh(geometry,material);

mesh.position.y = yOffset;

scene.add(mesh);

return mesh;
}

const blackWave = createWave(0x000000,2);
const redWave = createWave(0xff0000,0);
const greenWave = createWave(0x008000,-2);

let time = 0;

function animate(){

requestAnimationFrame(animate);

time += 0.02;

[blackWave,redWave,greenWave].forEach((wave,i)=>{

const pos = wave.geometry.attributes.position;

for(let j=0;j<pos.count;j++){

const x = pos.getX(j);

const y = Math.sin(x*1.5 + time + i)*0.4;

pos.setY(j,y);

}

pos.needsUpdate = true;

});

renderer.render(scene,camera);

}

animate();

window.addEventListener("resize",()=>{

camera.aspect = window.innerWidth/window.innerHeight;
camera.updateProjectionMatrix();
renderer.setSize(window.innerWidth,window.innerHeight);

});