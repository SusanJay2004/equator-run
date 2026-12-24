// Timber decks on the north bank, with a narrow opening at Read Bridge.
export const landings=[
 [-747,-382.93,-.417],[-735.4,-387.872,-.414],[-723.84,-392.757,-.465],
 [-709,-399.934,-.509],[-697.31,-405.875,-.537],[-686,-413.531,-.61],
 [-672.81,-421.63,-.631],[-632.816,-449.69,-.123],[-619.52,-451.541,-.125],
 [-605.252,-454.121,-.16],[-591.345,-456.707,-.045]
]
export function diningDeck(x:number,z:number){
 if(x< -754||x> -584||z> -377||z< -464)return false
 for(const [xx,zz] of landings)if((x-xx)**2+(z-zz)**2<5.357**2)return true
 return false
}
