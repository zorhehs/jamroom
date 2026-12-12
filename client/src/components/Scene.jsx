import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router-dom'
import { useSceneCover } from '../context/SceneContext.jsx'
import { startScene } from '../utils/scene/startScene.js'

const Scene = () => {
  const rootRef = useRef(null)
  const sceneRef = useRef(null)
  const { pathname } = useLocation()
  const cover = useSceneCover()
  const inRoom = pathname.startsWith('/room/')

  useEffect(() => {
    sceneRef.current = startScene(rootRef.current)
    return () => sceneRef.current.stop()
  }, [])

  useEffect(() => {
    sceneRef.current.setRoom(inRoom)
  }, [inRoom])

  useEffect(() => {
    sceneRef.current.setCover(inRoom ? cover : null)
  }, [inRoom, cover])

  return (
    <div className="scene" ref={rootRef} aria-hidden="true">
      <canvas className="scene-canvas" />
    </div>
  )
}

export default Scene
