const Ambient = ({ image }) => {
  return (
    <div className="ambient" aria-hidden="true">
      {image && <div key={image} className="ambient-art" style={{ backgroundImage: `url(${image})` }} />}
    </div>
  )
}

export default Ambient
