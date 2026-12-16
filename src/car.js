import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'

export async function mountCar(host, button, preferences) {
  const renderer = new THREE.WebGLRenderer({antialias:true,alpha:true})
  renderer.setPixelRatio(Math.min(devicePixelRatio,2))
  const scene = new THREE.Scene()
  const studio = new RoomEnvironment()
  const generator = new THREE.PMREMGenerator(renderer)
  scene.environment = generator.fromScene(studio,.04).texture
  studio.dispose()
  generator.dispose()
  const light = new THREE.DirectionalLight(0xfff7ea, 2)
  light.position.set(-4,6,3)
  scene.add(light)
  const { scene: car } = await new GLTFLoader().loadAsync('/mini_cooper_s/scene.gltf')
  const paint = new Set()
  car.traverse(({material:m})=>{
    if (!m) return
    if (m.name === 'Kuzov_Main_color') {
      paint.add(m)
      m.metalness=.36
      m.roughness=.24
    }
    if (['Kuzov_potolok','Mirrors_color'].includes(m.name)) {
      m.color.set('#16181c')
      m.roughness=.24
    }
    if (m.name==='Glass_Windows') m.color.set('#344250')
  })
  const camera = new THREE.PerspectiveCamera(25,1,.1,60)
  car.position.x=-.18
  scene.add(car)
  host.replaceChildren(renderer.domElement)
  const initial = -.78
  let angle = initial, start
  function draw() {
    const w=host.clientWidth,h=host.clientHeight
    if (!w || !h) return
    for(const m of paint) m.color.set(preferences.paint)
    const radius=Math.max(5.8,10.5*h/w)
    camera.position.set(radius*Math.sin(angle),.7+radius*.24,radius*Math.cos(angle))
    camera.lookAt(0,.69,0)
    camera.aspect=w/h
    camera.updateProjectionMatrix()
    renderer.setSize(w,h)
    renderer.render(scene,camera)
  }
  new ResizeObserver(draw).observe(host)
  host.onpointerdown=e=>{host.setPointerCapture(e.pointerId);start={x:e.clientX,angle}}
  host.onpointermove=e=>{
    if(start) {angle=start.angle-(e.clientX-start.x)*.012; draw()}
  }
  host.onlostpointercapture=()=>{start=null}
  host.ondblclick=()=>{angle=initial;draw()}
  button.onclick=()=>{angle+=Math.PI/2;draw()}
  draw()
  return draw
}
