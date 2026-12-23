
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

export function calculateQuote(
    agreed:number,
    emergency:boolean,
    multiplier:number,
    preference:number,
    visitFee:number = 100
){
    if (
        !Number.isSafeInteger(agreed) ||
        agreed <= 0 ||
        !Number.isFinite(multiplier) ||
        multiplier <= 0 ||
        !Number.isSafeInteger(preference) ||
        preference < 0
    ) throw new Error('Invalid quotation pricing.');

    const rate = emergency ? multiplier : 1;
    const scaled = (n:number) => Math.round(Math.round(n * rate * 1e6) / 1e6);
    const base = scaled(agreed) + scaled(visitFee);

    return {
        base,
        visitFee,
        preference,
        subtotal:base + preference
    };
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
