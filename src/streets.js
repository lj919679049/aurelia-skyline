// Shared street datum. Viaduct foundations, guideways and surface traffic use
// the same grid in each quadrant. The central bay cuts a quarter-circle from it.
export const S=156,AX=139,HALF=2185,PLAZA=4.32,HEIGHT=4,QUAY=86
export const asphalt=4.166
export function roadside({x,z},extra=0){
  const near=d=>Math.abs((Math.abs(d)+S*1.5-AX)%S-S*.5)
  return Math.min(Math.abs(x),Math.abs(z))>68&&Math.min(near(x),near(z))>13.8+extra
}
export function edgeOffset(t){
  const r=538
  if(t>=r+QUAY)return QUAY
  return QUAY+r-Math.sqrt(Math.max(0,r*r-(QUAY+r-t)**2))
}
export const apron=t=>t===AX?QUAY+546:t===AX+S?edgeOffset(t)+9:QUAY+40
