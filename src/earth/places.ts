export type Place=readonly [lon:number,lat:number]
export const guwahati:Place=[91.74,26.15]
// Position and a visual height for the column of light. Heights are decorative, not data.
export const cities:readonly (readonly [string,number,number,number])[]=[
  ['Guwahati',91.74,26.15,1.35],['Delhi',77.21,28.61,1],['Mumbai',72.88,19.08,1],['Bengaluru',77.59,12.97,.92],['Chennai',80.27,13.08,.8],
  ['Kolkata',88.36,22.57,.92],['Hyderabad',78.48,17.39,.85],['Ahmedabad',72.57,23.02,.72],['Pune',73.86,18.52,.6],['Jaipur',75.79,26.91,.62],
  ['Lucknow',80.95,26.85,.66],['Patna',85.14,25.59,.6],['Bhopal',77.41,23.26,.5],['Nagpur',79.09,21.15,.55],['Kochi',76.27,9.93,.6],
  ['Thiruvananthapuram',76.95,8.52,.42],['Visakhapatnam',83.22,17.69,.5],['Bhubaneswar',85.82,20.3,.55],['Ranchi',85.33,23.34,.42],['Raipur',81.63,21.25,.46],
  ['Chandigarh',76.78,30.73,.52],['Srinagar',74.8,34.08,.5],['Leh',77.58,34.16,.34],['Shillong',91.88,25.57,.4],['Imphal',93.94,24.82,.46],
  ['Agartala',91.28,23.83,.4],['Itanagar',93.61,27.08,.4],['Dibrugarh',94.91,27.47,.46],['Siliguri',88.43,26.73,.42],['Varanasi',82.99,25.32,.46],
  ['Indore',75.86,22.72,.5],['Surat',72.83,21.17,.55],['Coimbatore',76.96,11.02,.46],['Madurai',78.12,9.93,.42],['Panaji',73.83,15.49,.4],
  ['Sri Vijaya Puram',92.74,11.67,.34],['Amritsar',74.87,31.63,.42],['Dehradun',78.03,30.32,.4],['Jodhpur',73.02,26.24,.4],['Aizawl',92.72,23.73,.34],
  ['Kohima',94.11,25.67,.34],['Gangtok',88.61,27.33,.34]]
const at=(name:string):Place=>{const c=cities.find(c=>c[0]===name)!;return [c[1],c[2]]}
const pairs='Guwahati>Delhi Guwahati>Kolkata Guwahati>Bengaluru Guwahati>Mumbai Guwahati>Imphal Guwahati>Dibrugarh Guwahati>Hyderabad Delhi>Mumbai Delhi>Srinagar Delhi>Lucknow Mumbai>Bengaluru Bengaluru>Kochi Kolkata>Chennai Hyderabad>Nagpur Ahmedabad>Jaipur Chennai>Madurai Kolkata>Patna Bhubaneswar>Raipur'
export const routes=pairs.split(' ').map(p=>p.split('>').map(at) as [Place,Place])
// Seen from farther out: the world the lights belong to.
export const wide:[Place,Place][]=[[[-.1,51.5],[55.3,25.2]],[[55.3,25.2],[77.2,28.6]],[[3.4,6.5],[36.8,-1.3]],[[36.8,-1.3],[72.9,19.1]],[[31.2,30],[-.1,51.5]],
  [[77.6,13],[103.8,1.35]],[[91.74,26.15],[139.7,35.7]],[[103.8,1.35],[151.2,-33.9]],[[2.3,48.9],[31.2,30]],[[91.74,26.15],[103.8,1.35]]]
