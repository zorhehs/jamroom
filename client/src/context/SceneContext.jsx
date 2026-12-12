import { createContext, useContext, useEffect, useState } from 'react'

const SceneContext = createContext({ cover: null, setCover: () => {} })

export const SceneProvider = ({ children }) => {
  const [cover, setCover] = useState(null)

  return (
    <SceneContext.Provider value={{ cover, setCover }}>
      {children}
    </SceneContext.Provider>
  )
}

export const useSceneCover = () => useContext(SceneContext).cover

export const useTintScene = (image) => {
  const { setCover } = useContext(SceneContext)

  useEffect(() => {
    setCover(image || null)
  }, [image])

  useEffect(() => () => setCover(null), [])
}
