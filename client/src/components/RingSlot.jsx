const RingSlot = ({ strength = 1, children }) => {
  return (
    <div className="ring-slot" data-ring={strength}>
      {children}
    </div>
  )
}

export default RingSlot
