import { COMPANY, COMPANY_PHONES } from '@/lib/company'
import { PaperData } from '@/lib/paper'

/** The four-page service contract. The wording is the business's own; only the client's details change. */
export default function ContractTemplate({ data }: { data: PaperData }) {
    return (
        <div dir="rtl">
            <style>{'@page { size: A4 portrait; margin: 0; }'}</style>

            {/* ================= PAGE 1 ================= */}
            <div className="paper paper-a4 justify-between">
                <div>
                    {/* Header Logo */}
                    <div className="flex justify-center mb-6">
                        <img src="/invoice-logo.png" alt="OUSSAMA AUTO" className="h-14 w-auto" />
                    </div>

                    {/* Contract Title */}
                    <div className="text-center mb-8">
                        <h1 className="text-xl md:text-2xl font-bold leading-relaxed text-[#17191c] border-b-2 border-[#17191c] pb-2 inline-block">
                            عقد خدمات استشارية وإدارية لاستيراد سيارات أقل من 3 سنوات
                            <br />
                            من كوريا الجنوبية و الصين
                        </h1>
                    </div>

                    {/* Preamble */}
                    <p className="text-sm leading-relaxed text-justify mb-8 text-[#17191c]" contentEditable suppressContentEditableWarning>
                        حرصًا من الطرفين على تنظيم العلاقة المهنية بينهما بشكل قانوني وشفاف، وبناءً على طلب العميل في الاستفادة من خدمات استشارية وإدارية تتعلق بعملية استيراد سيارة من كوريا الجنوبية و الصين، فقد تم إبرام هذا العقد بين كل من مزود الخدمة والعميل، وفقًا للشروط والأحكام المبينة أدناه، والتي يلتزم الطرفان باحترامها وتنفيذها بحسن نية.
                    </p>

                    {/* Parties Details */}
                    <div className="space-y-6 text-sm">
                        {/* Service Provider */}
                        <div className="border border-[#d9dcde] rounded-md p-5 bg-[#f1f2f2]">
                            <h2 className="font-bold text-base text-[#17191c] mb-3 border-b border-[#d9dcde] pb-1">
                                مزود الخدمة:
                            </h2>
                            <div className="space-y-2 text-[#17191c] leading-normal">
                                <p><strong className="font-bold">الاسم الكامل :</strong> بولمناخر أسامة ممثلا عنه بولمناخر معتصم بالله</p>
                                <p><strong className="font-bold">الصفة :</strong> مسؤول تسيير عقود الصفقات</p>
                                <p><strong className="font-bold">النشاط :</strong> تقديم خدمات استشارية وإدارية متعلقة باستيراد السيارات الأقل من ثلاث سنوات من كوريا الجنوبية و الصين</p>
                                <p><strong className="font-bold">العنوان :</strong> الشارع الكبير الميلية جيجل</p>
                                <p><strong className="font-bold">رقم الهاتف :</strong> <bdi>{COMPANY_PHONES}</bdi></p>
                                <p><strong className="font-bold">البريد الالكتروني :</strong> <bdi>{COMPANY.email}</bdi></p>
                            </div>
                        </div>

                        {/* Client Details */}
                        <div className="border border-[#d9dcde] rounded-md p-5 bg-[#f1f2f2]">
                            <h2 className="font-bold text-base text-[#17191c] mb-3 border-b border-[#d9dcde] pb-1">
                                العميل:
                            </h2>
                            <div className="space-y-2 text-[#17191c] leading-normal">
                                <p>
                                    <strong className="font-bold">الاسم :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning className="font-bold">{data.name}</span>
                                </p>
                                <p>
                                    <strong className="font-bold">رقم بطاقة التعريف / NIN :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning dir="ltr">{data.id}</span>
                                </p>
                                <p>
                                    <strong className="font-bold">العنوان :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning dir="auto" className="inline-block">{data.address}</span>
                                </p>
                                <p>
                                    <strong className="font-bold">رقم الهاتف :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning dir="ltr">{data.phone}</span>
                                </p>
                                <p>
                                    <strong className="font-bold">الرمز البريدي :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning dir="ltr">{data.postalCode}</span>
                                </p>
                                <p>
                                    <strong className="font-bold">البريد الالكتروني :</strong>{' '}
                                    <span contentEditable suppressContentEditableWarning dir="ltr">{data.email}</span>
                                </p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-left text-xs text-[#5b6167] pt-4 border-t border-[#d9dcde]">
                    الصفحة 1 من 4
                </div>
            </div>

            {/* ================= PAGE 2 ================= */}
            <div className="paper paper-a4 justify-between">
                <div>
                    <p className="mb-6 text-xs text-[#5b6167]">عقد خدمات استشارية وإدارية</p>

                    <div className="space-y-6 text-sm leading-relaxed text-justify text-[#17191c]">
                        {/* Article 1 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 01: موضوع العقد</h3>
                            <p contentEditable suppressContentEditableWarning>
                                يُكلف «العميل» بموجب هذا العقد «مزود الخدمة» للقيام بتقديم خدمات استشارية وإدارية تتعلق بإجراءات استيراد سيارة (أقل من ثلاث سنوات) من كوريا الجنوبية و الصين، وذلك وفقًا للشروط المفصلة أدناه.
                            </p>
                        </div>

                        {/* Article 2 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 02: الخدمات المقدمة:</h3>
                            <div className="space-y-1.5 pr-2" contentEditable suppressContentEditableWarning>
                                <p>- تقديم استشارة أولية حول شروط وإجراءات الاستيراد.</p>
                                <p>- البحث عن عروض مناسبة وفق مواصفات العميل.</p>
                                <p>- التحقق من الوثائق التقنية والتجارية الخاصة بالمركبة.</p>
                                <p>- تقديم تقدير شامل للتكاليف (سعر السيارة، الشحن، إلخ).</p>
                                <p>- الاتفاق مع المورد الكوري أو الصيني وشراء السيارة باسم العميل (ثمن السيارة + مصاريف الشحن).</p>
                                <p>- تنسيق عملية الشحن إلى أحد الموانئ الجزائرية (حسب الاتفاق) إلى غاية وصول السيارة.</p>
                                <p>- تزويد العميل بكافة الوثائق اللازمة لاستلام السيارة واستكمال إجراءات الجمركة.</p>
                            </div>
                            <div className="mt-3 p-3 bg-[#f1f2f2] rounded-md border-s-2 border-[#17191c] text-xs font-semibold" contentEditable suppressContentEditableWarning>
                                ملاحظة: تقتصر خدمات مزود الخدمة على إيصال السيارة إلى أحد الموانئ في الجزائر، وتبقى جميع الإجراءات الجمركية وتكاليفها تحت مسؤولية العميل.
                            </div>
                        </div>

                        {/* Article 3 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 03: أتعاب الخدمة:</h3>
                            <div contentEditable suppressContentEditableWarning>
                                <p>تم الاتفاق على أن أتعاب مزود الخدمة مقابل تنفيذ المهام أعلاه هي:</p>
                                <p className="font-bold my-1 text-base">خمسون ألف دينار جزائري (50,000 دج).</p>
                                <p>وتُدفع على النحو التالي:</p>
                                <p className="pr-3 font-semibold">• 50.000 دج (<bdi dir="ltr">100%</bdi>) عند توقيع العقد</p>
                            </div>
                        </div>

                        {/* Article 4 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 04: مدة التنفيذ:</h3>
                            <p contentEditable suppressContentEditableWarning>
                                يبدأ هذا العقد من تاريخ توقيعه من قبل الطرفين، ويظل ساري المفعول إلى حين إتمام الخدمات موضوع العقد أو بإنهائه من قبل أحد الطرفين وفقًا للشروط المحددة أدناه.
                            </p>
                        </div>
                    </div>
                </div>

                <div className="text-left text-xs text-[#5b6167] pt-4 border-t border-[#d9dcde]">
                    الصفحة 2 من 4
                </div>
            </div>

            {/* ================= PAGE 3 ================= */}
            <div className="paper paper-a4 justify-between">
                <div>
                    <p className="mb-6 text-xs text-[#5b6167]">عقد خدمات استشارية وإدارية</p>

                    <div className="space-y-6 text-sm leading-relaxed text-justify text-[#17191c]">
                        {/* Article 5 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 05: المسؤوليات:</h3>
                            <div className="space-y-2 text-xs md:text-sm" contentEditable suppressContentEditableWarning>
                                <p className="font-bold">• يتعهد مزود الخدمة بما يلي:</p>
                                <p className="pr-4">- فحص السيارة قبل شرائها من خلال زيارة ميدانية أو عن طريق وكيل موثوق.</p>
                                <p className="pr-4">- إخضاع السيارة لفحص تقني لدى الشركة المصنعة أو مركز معتمد لضمان سلامتها الميكانيكية والتقنية.</p>
                                <p className="pr-4">- تقديم تقرير مفصل عن حالة السيارة للعميل قبل الشراء، يشمل حالة المحرك، عدد الكيلومترات، الهيكل الخارجي، والتجهيزات.</p>

                                <p className="font-bold pt-2">• رغم ذلك، لا يتحمل مزود الخدمة أي مسؤولية عن:</p>
                                <p className="pr-4">- الأعطال أو العيوب التي قد تظهر لاحقًا بعد الشحن أو عند الاستعمال، والتي لم يكن بالإمكان كشفها أثناء الفحص.</p>
                                <p className="pr-4">- تأخيرات أو عراقيل ناتجة عن أطراف خارجية (موردون، شركات شحن، الجمارك...).</p>

                                <p className="font-bold pt-2">• يلتزم العميل بما يلي:</p>
                                <p className="pr-4">- توفير معلومات دقيقة ومحدثة.</p>
                                <p className="pr-4">- تسديد تكاليف شراء السيارة والشحن في الآجال المتفق عليها.</p>
                                <p className="pr-4">- متابعة جميع الإجراءات الجمركية وتحمل الرسوم المتعلقة بها بعد وصول السيارة.</p>
                            </div>
                        </div>

                        {/* Article 6 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 06: القوة القاهرة:</h3>
                            <p contentEditable suppressContentEditableWarning>
                                في حال وقوع أحداث استثنائية خارجة عن الإرادة (كالحروب، الكوارث الطبيعية، الأزمات الصحية، قرارات حكومية مفاجئة...) تؤدي إلى تعذر تنفيذ العقد كليًا أو جزئيًا، يتم تعليق الالتزامات التعاقدية دون تحمل أي طرف للمسؤولية، إلى حين زوال تلك الظروف.
                            </p>
                        </div>

                        {/* Article 7 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 07: فسخ العقد:</h3>
                            <div className="space-y-1.5" contentEditable suppressContentEditableWarning>
                                <p>يجوز لأي طرف فسخ هذا العقد بإشعار كتابي للطرف الآخر قبل 7 أيام على الأقل، مع احترام ما يلي:</p>
                                <p className="pr-3">• يحتفظ مزود الخدمة بحقه في المطالبة بأتعابه عن الأعمال المنجزة قبل الفسخ.</p>
                                <p className="pr-3 font-semibold">• في حالة فسخ العقد لا يمكن استرداد مبلغ المقدم (العربون) الذي تم دفعه لحجز السيارة.</p>
                                <p className="pr-3">• في حال إخلال أحد الطرفين بالتزاماته، يحق للطرف الآخر إنهاء العقد دون إشعار إذا لم يتم تصحيح الوضع خلال 7 أيام من تاريخ التبليغ.</p>
                            </div>
                        </div>
                    </div>
                </div>

                <div className="text-left text-xs text-[#5b6167] pt-4 border-t border-[#d9dcde]">
                    الصفحة 3 من 4
                </div>
            </div>

            {/* ================= PAGE 4 ================= */}
            <div className="paper paper-a4 justify-between">
                <div>
                    <p className="mb-6 text-xs text-[#5b6167]">عقد خدمات استشارية وإدارية</p>

                    <div className="space-y-6 text-sm leading-relaxed text-justify text-[#17191c]">
                        {/* Article 8 */}
                        <div>
                            <h3 className="font-bold text-base mb-2 ">المادة 08: تسوية النزاعات</h3>
                            <p contentEditable suppressContentEditableWarning>
                                في حال نشوء أي نزاع يتعلق بتفسير أو تنفيذ هذا العقد، يسعى الطرفان لحله وديًا. وإن تعذر ذلك، يُحال النزاع إلى الجهة القضائية المختصة بمحكمة الميلية / جيجل.
                            </p>
                        </div>

                        {/* Additional Terms Block */}
                        <div className="border border-dashed border-[#d9dcde] rounded-md p-4 bg-[#f1f2f2]">
                            <h4 className="font-bold text-xs text-[#5b6167] mb-1">شروط وملاحظات إضافية (Conditions Supplémentaires) :</h4>
                            <div 
                                className="min-h-[60px] text-xs text-[#17191c] leading-normal" 
                                contentEditable 
                                suppressContentEditableWarning
                            >
                                يقر الطرفان بموافقتهما التامة على كافة البنود الواردة أعلاه بدون أي تحفظ.
                            </div>
                        </div>

                        {/* Signing statement */}
                        <div className="pt-4">
                            <p className="font-bold text-base">
                                حرر هذا العقد بالميلية ، بتاريخ{' '}
                                <span contentEditable suppressContentEditableWarning className="">{data.date}</span>
                            </p>
                        </div>

                        {/* Signatures Area */}
                        <div className="pt-8">
                            <h4 className="font-bold text-base mb-6 ">الإمضاءات:</h4>
                            <div className="grid grid-cols-2 gap-12 text-sm">
                                {/* Service Provider */}
                                <div className="space-y-12">
                                    <div>
                                        <span className="font-bold text-[#17191c]">مزود الخدمة:</span>
                                        <p className="mt-1 font-semibold text-[#17191c]">الاسم: بولمناخر معتصم بالله</p>
                                    </div>
                                    <div>
                                        <span className="font-bold text-[#5b6167]">الإمضاء والختم:</span>
                                        <div className="mt-4 w-48 border-b-2 border-[#17191c] border-dotted h-16"></div>
                                    </div>
                                </div>

                                {/* Client */}
                                <div className="space-y-12">
                                    <div>
                                        <span className="font-bold text-[#17191c]">العميل:</span>
                                        <p className="mt-1 font-semibold text-[#17191c]" contentEditable suppressContentEditableWarning>
                                            الاسم: {data.name}
                                        </p>
                                    </div>
                                    <div>
                                        <span className="font-bold text-[#5b6167]">الإمضاء:</span>
                                        <div className="mt-4 w-48 border-b-2 border-[#17191c] border-dotted h-16"></div>
                                    </div>
                                </div>
                            </div>
                        </div>

                        {/* Gratitude footer */}
                        <div className="text-center pt-12 pb-4">
                            <h3 className="text-2xl font-bold">
                                نشكركم على ثقتكم
                            </h3>
                        </div>
                    </div>
                </div>

                <div className="text-left text-xs text-[#5b6167] pt-4 border-t border-[#d9dcde]">
                    الصفحة 4 من 4
                </div>
            </div>
        </div>
    )
}
