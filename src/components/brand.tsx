// The founders' mark, traced from the original artwork: two blades, each turned once by half a circle.
export const blades=[
  'M249.4 2.5C199.9 21 148.2 40.2 97.8 59 67.5 70.3 43.6 86.6 43.6 123.5 44.3 140 54.1 157.4 68.3 166 60.2 147.1 68.4 125.5 87.9 118c40-15 79.8-30.7 119.8-45.6C235.8 60.9 252 33.3 249.4 2.5Z',
  'M47.4 79.6C19.1 93.6-.4 127 1.7 159.5c0 29.2 21.6 57.3 48.2 69.4 12.7 5.7 25.1 12 37.8 17.7 10.3 4.7 20.4 4.9 31.1.9 16.9-6.6 34.3-12.8 50.9-19.9-30.4-14.3-60.9-28.5-91.4-42.8C54.5 174 32.6 152.1 32.6 124.6 32.2 107.4 37.6 92.6 47.4 79.6Z'
]
export function Mark({size=34}:{size?:number}){
  return <svg className="mark" aria-hidden="true" width={size*.705} height={size} viewBox="0 0 268 380" fill="currentColor">
    <path d={blades[0]}/><path d={blades[1]}/>
    <g transform="rotate(180 134 190)"><path d={blades[0]}/><path d={blades[1]}/></g>
  </svg>
}
export function Wordmark({height=14}:{height?:number}){
  return <svg className="wordmark" aria-hidden="true" height={height} width={height*10.4} viewBox="0 0 416 40" fill="currentColor">
    <path d="M26.6 6.9C23.3 4.4 19.5 3.1 15.4 3.1 8.6 3.1 4.4 6 4.4 10.5c0 11.2 22 5.5 22 17.4 0 5.2-4.6 8.5-11.6 8.5-5.1 0-9.6-1.9-12.8-5.2" fill="none" stroke="currentColor" strokeWidth="6.3"/>
    <path d="M54 .2h6.6v39H54zM79 .2h7.8L71.4 19.3l15.5 19.9H79L63 19.3zM109.6.2h6.6v39h-6.6zM142.4.2h6.6v32.6h19.7v6.4h-26.3zM191.6.2h6.6v32.6H218v6.4h-26.4zM240.6.2h27.5v6.3h-27.5zM240.6 16.7h25v6.2h-18.4v9.9h21.1v6.4h-27.7zM292.6.2H311c7.6 0 12.2 4.5 12.2 11.6 0 6.2-3 10.6-8.2 12.7l8.9 14.7h-7.6l-8.3-13.6h-8.8v13.6h-6.6V19.5h17.7c4.1 0 6.2-2.3 6.2-6.5s-2.1-6.5-6.2-6.5h-17.7zM347.6.2h6.6v39h-6.6zM392.4.2h7.4l16 39h-7.4L396.1 9.1l-12.3 30.1h-7.4z"/>
  </svg>
}
// A single blade marks a kind of work wherever it appears, in that kind's colour.
export function Blade(){return <svg className="blade" aria-hidden="true" viewBox="42 0 210 168" fill="currentColor"><path d={blades[0]}/></svg>}
