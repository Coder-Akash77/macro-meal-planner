import { useLayoutEffect, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Object3D, Vector2 } from "three";

// A cross-section from the foot to the lip and back to the centre of the dish.
const profile = [[0, -.20], [.85, -.20], [.92, -.16], [1.68, .02], [1.78, .16],
  [1.76, .20], [1.68, .19], [1.43, .08], [1.12, .015], [0, .015]].map(([r,y]) => new Vector2(r,y));

function Oval({ color, ...props }) {
  return <mesh {...props}><sphereGeometry args={[1, 24, 16]} />
    <meshStandardMaterial color={color} roughness={0.64} /></mesh>;
}

function Rice() {
  const grains = useRef();
  useLayoutEffect(() => {
    const grain = new Object3D();
    for (let i = 0; i < grains.current.count; i++) {
      const angle = i * 2.39996;
      const radius = Math.sqrt((i + .5) / grains.current.count);
      grain.position.set(.57 * radius * Math.cos(angle), .31 * Math.sqrt(1 - radius ** 2), .65 * radius * Math.sin(angle));
      grain.rotation.set(.2 * Math.sin(angle), angle, .16);
      grain.scale.set(.075, .034, .035);
      grain.updateMatrix();
      grains.current.setMatrixAt(i, grain.matrix);
    }
    grains.current.instanceMatrix.needsUpdate = true;
  }, []);
  return <group position={[-.65, .12, .28]}>
    <Oval color="#f3dfb4" scale={[.59,.31,.68]} />
    <instancedMesh ref={grains} args={[null, null, 125]}>
      <sphereGeometry args={[1, 8, 6]} /><meshStandardMaterial color="#fff0d0" />
    </instancedMesh>
  </group>;
}

function Broccoli({ position, rotation }) {
  return <group position={position} rotation={[0, rotation, .22]} scale={.8}>
    <mesh position={[0,.14,0]}><cylinderGeometry args={[.13,.085,.30,9]} /><meshStandardMaterial color="#a7bd61" /></mesh>
    {[[0,.46,0],[-.16,.36,.08],[.14,.37,.10],[.05,.37,-.16]].map((p,i) =>
      <mesh key={i} position={p} scale={[.22,.18,.20]}><icosahedronGeometry args={[1,1]} />
        <meshStandardMaterial flatShading color={["#42853e","#579647","#326f35","#639c48"][i]} /></mesh>)}
  </group>;
}

function MealPlate({ spinning }) {
  const plate = useRef(null);
  useFrame((_, delta) => {
    if (spinning) plate.current.rotation.y += Math.min(delta, .1) * .32;
  });
  return <group ref={plate}>
      <mesh><latheGeometry args={[profile,72]} /><meshStandardMaterial color="#fffae7" roughness={.28} /></mesh>
      <mesh position={[0,.202,0]} rotation={[-Math.PI/2,0,0]}>
        <torusGeometry args={[1.716,.016,8,80]} /><meshStandardMaterial color="#386752" /></mesh>
      <Rice />
      <group position={[.56,.20,.28]} rotation={[0,-.56,0]}>
        <Oval color="#d68a48" scale={[.49,.22,.74]} />
        {[-.36,-.12,.12,.36].map(z => <Oval key={z} position={[0,.20 * Math.sqrt(1 - (z/.74)**2),z]}
          rotation={[0,.15,0]} scale={[.34,.018,.031]} color="#8d4a29" />)}
      </group>
      {[[-.74,.07,-.62],[-.30,.07,-.88],[.14,.08,-.80]].map((p,i) => <Broccoli key={i} position={p} rotation={i*2} />)}
      {[[.77,.22,-.58],[1.04,.20,-.29],[-.04,.20,1.05]].map((p,i) => <group key={i} position={p}>
        <Oval color="#e84a29" scale={[.19,.18,.19]} />
        <Oval position={[0,.168,0]} color="#567536" scale={[.07,.018,.045]} />
      </group>)}
  </group>;
}

export default function MealScene({ spinning, onReady, onFailure }) {
  return <Canvas frameloop={spinning ? "always" : "demand"} dpr={[1, 1.5]} camera={{ position:[0,4.3,4.9], fov:31 }}
    gl={{ alpha:true, antialias:true }} onCreated={({gl}) => {
      gl.domElement.addEventListener("webglcontextlost", onFailure, { once:true });
      onReady();
    }}>
    <hemisphereLight args={["#fff7e0","#869784",1.9]} />
    <directionalLight position={[-3,6,3]} intensity={2.9} color="#fff2d8" />
    <MealPlate spinning={spinning} />
  </Canvas>;
}
