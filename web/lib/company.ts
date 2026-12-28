/** Contact details as printed on papers and sent to clients. The website shows the same ones. */
export const COMPANY = {
    email: 'info@oussamaauto.com',
    phoneKorea: '+82 1068737079',
    phonesAlgeria: ['0782769427', '0557060478'],
    officeMap: 'https://maps.app.goo.gl/GiNXwTdqgbikJNz59',
} as const

export const COMPANY_PHONES = [COMPANY.phoneKorea, ...COMPANY.phonesAlgeria].join(' / ')
