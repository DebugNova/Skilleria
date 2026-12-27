import {blades} from './brand-paths'
export {blades}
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
