
export const redemptionTiers = Object.freeze([
    {coins:1000,discount:200},
    {coins:500,discount:75},
    {coins:250,discount:30},
    {coins:100,discount:10}
]);

export type Benefit = {
    coins:number;
    discount:number;
};

export function offerBounds(
    amount:number,
    round:number,
    previous:number
){
    const min = Math.max(1, previous);
    const max = amount - 1;

    return {
        min,
        max,
        allowed:
            Number.isSafeInteger(amount) &&
            Number.isSafeInteger(round) &&
            Number.isSafeInteger(min) &&
            round >= 0 &&
            round < 3 &&
            min <= max
    };
}

export function validOffer(
    value:number,
    amount:number,
    round:number,
    previous:number
){
    const bounds = offerBounds(amount,round,previous);

    return bounds.allowed &&
        Number.isSafeInteger(value) &&
        value >= bounds.min &&
        value <= bounds.max;
}

export function quotePricingV2(amount:number,emergency:boolean){
    const q=Number(amount);
    if(!Number.isSafeInteger(q)||q<1||q>100000)throw Error('Invalid quotation.');
    const a=emergency?85:90,b=emergency?85:87,c=emergency?80:85;
    const l1=200*a/100,l2=l1+300*b/100;
    const base=Math.round(q<=l1?q*100/a:q<=l2?200+(q-l1)*100/b:500+(q-l2)*100/c);
    const fee=base-q;
    const f1=200*(100-a)/100,f2=300*(100-b)/100;
    const platformFee=Math.round((Math.min(fee,f1)*60+Math.min(Math.max(fee-f1,0),f2)*65+Math.max(fee-f1-f2,0)*70)/100);
    return {quotation:q,base,platformFee,convenienceFee:fee-platformFee,workerEarning:q,totalFee:fee};
}

export function calculateQuote(
    agreed:number,
    emergency:boolean,
    _multiplier:number,
    preference:number,
    _visitFee:number=0
){
    if(!Number.isSafeInteger(preference)||preference<0)throw Error('Invalid preference fee.');
    const p=quotePricingV2(agreed,emergency);
    return {...p,visitFee:0,preference,subtotal:p.base+preference};
}

export function quotationItemRows(
    quote:{amount:unknown;breakdown?:Record<string,unknown>|null},
    agreed:number
):Array<[string,number]>{
    const b=quote.breakdown;
    if(!b)return [];

    const v=[
        Number(b.labour||0),
        Number(b.parts||0)+Number(b.material||0),
        Number(b.other||0)
    ];

    if(!v.every(n=>Number.isSafeInteger(n)&&n>=0)||
       v.reduce((a,b)=>a+b,0)!==Number(quote.amount))return [];

    const rows:Array<[string,number]>=[
        ['Labour',v[0]],
        ['Parts & material',v[1]],
        ['Other',v[2]]
    ];

    const discount=Number(quote.amount)-agreed;
    if(discount>0)rows.push(['Negotiation discount',-discount]);

    return rows;
}

export function signedMoney(n:number){
    return (n<0?'-':'')+money(Math.abs(n));
}

export function availableBenefits(balance:number,base:number){
    return redemptionTiers.filter(
        tier => tier.coins <= balance && tier.discount <= base
    );
}

export function finalAmount(
    base:number,
    preference:number,
    benefit:Benefit|null,
    passId:number|null
){
    if (passId !== null) {
        if (preference > 0 || benefit !== null) {
            throw new Error('Invalid combined benefits.');
        }

        return 0;
    }

    if (benefit && (
        !redemptionTiers.some(
            tier =>
                tier.coins === benefit.coins &&
                tier.discount === benefit.discount
        ) || benefit.discount > base
    )) throw new Error('Invalid QuickCoins redemption.');

    return Math.max(
        0,
        base + preference - (benefit?.discount ?? 0)
    );
}

export function money(value:number){
    return Number.isFinite(value) && value >= 0
        ? '₹' + value.toLocaleString(
            'en-IN',{maximumFractionDigits:2}
        )
        : '—';
}
