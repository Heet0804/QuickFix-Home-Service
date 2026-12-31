const fs=require('fs'),assert=require('node:assert/strict');
const next=fs.existsSync('components/customer/quotation-logic.ts');
const read=f=>fs.readFileSync(f,'utf8').replace(/\r\n/g,'\n');

function extract(s,a,b){
    const i=s.indexOf(a),j=s.indexOf(b,i+a.length);
    assert(i>=0&&j>i);
    return s.slice(i,j);
}

let pricing=next
    ?extract(read('components/customer/quotation-logic.ts'),'export function quotePricingV2(','export function calculateQuote(').replace('export ','')
    :extract(read('js/customer/index.js'),'function qfPricingV2(','function qfQuoteBase(');

let route=next
    ?extract(read('components/customer/booking-tracking.tsx'),'function qfRemainingRoute(','type Route={')
    :extract(read('js/customer/index.js'),'function qfRemainingRoute(','async function _drawOrUpdateRoute(');

if(next){
    const strip=require('node:module').stripTypeScriptTypes;
    pricing=strip(pricing);
    route=strip('type Pair=[number,number]; type Point={lat:number;lng:number};\n'+route);
}

const price=Function(pricing+';return '+(next?'quotePricingV2':'qfPricingV2'))();
const trim=Function(route+';return qfRemainingRoute')();

for(const emergency of [false,true]){
    let prev=0;

    for(let q=1;q<=100000;q++){
        const p=price(q,emergency);

        assert(
            p.workerEarning===q&&
            p.base===q+p.platformFee+p.convenienceFee&&
            p.base>=prev&&
            p.platformFee>=0&&
            p.convenienceFee>=0
        );

        prev=p.base;
    }
}

const points=[[19,72],[19,72.001],[19,72.002]];
const a=trim(points,{lat:19,lng:72.0005});
const b=trim(points,{lat:19,lng:72.0015},a.progress);

assert(b.progress>a.progress&&b.ratio<a.ratio);
assert.equal(trim(points,{lat:19,lng:72.0014},b.progress).progress,b.progress);
assert.equal(trim(points,{lat:19,lng:72.002},b.progress).points.length,0);

console.log('[PASS] 200,000 pricing combinations and remaining-route tests');
