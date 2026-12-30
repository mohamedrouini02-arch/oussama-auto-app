/** Cut-out pictures in public/cars, with the names each model is sold under. The shadow on the ground is part of each picture. */
const CUTS: [file: string, names: RegExp][] = [
    ['renault-arkana', /arkana|xm3/i],
    ['chevrolet-spark', /spark/i],
    ['kia-morning', /morning|picanto/i],
    ['kia-seltos', /seltos/i],
    ['kia-sportage', /sportage/i],
    ['kia-sorento', /sorento/i],
    ['kia-k5', /\bk5/i],
    ['kia-k3', /\bk3|cerato/i],
    ['hyundai-tucson', /tuc?son/i],
    ['hyundai-elantra', /elantra|avante/i],
    ['hyundai-santafe', /santa ?fe/i],
    ['hyundai-venue', /venue/i],
    ['hyundai-casper', /casper/i],
]

/** The picture of a model, or null when we have none for it. */
export function carCut(model: string | null | undefined) {
    const cut = CUTS.find(([, names]) => names.test(model || ''))
    return cut ? `/cars/${cut[0]}.webp` : null
}
