// Loaded only for Reprise. Same locale and column order as PutsI18n.
(()=>{
 'use strict';
 const languages=['pt-BR','en','zh-CN','hi','es','ar'];
 const rows=new Map(`
Trecho em prévia|Previewing section|预览片段|अंश का पूर्वावलोकन|Vista previa del tramo|معاينة المقطع
Toque ou use as setas para explorar|Tap or use arrow keys to explore|轻触或使用方向键探索|खोजने के लिए टैप करें या तीर कुंजियाँ दबाएँ|Toca o usa las flechas para explorar|المس أو استخدم الأسهم للاستكشاف
O trecho saiu da janela ao vivo|Section left the live window|片段已离开实时窗口|अंश लाइव विंडो से बाहर है|El tramo salió de la ventana en vivo|خرج المقطع من النافذة المباشرة
Mais largo · mais graves|Wider · more bass|较宽 · 低音更多|ज़्यादा चौड़ा · ज़्यादा बास|Más ancho · más graves|أعرض · جهير أكثر
Mais estreito · menos graves|Narrower · less bass|较窄 · 低音更少|कम चौड़ा · कम बास|Más estrecho · menos graves|أضيق · جهير أقل
Suave|Soft|轻柔|हल्का|Suave|هادئ
Forte|Loud|强劲|तेज़|Fuerte|قوي
Detalhes distantes reduzidos|Reduced distant detail|已减少远处细节|दूर के विवरण कम किए गए|Menos detalle a distancia|تفاصيل بعيدة أقل
Esquerda e direita|Left and right|左右声道|बायाँ और दायाँ|Izquierda y derecha|اليسار واليمين
Compare os lados nas orelhas ou nos gráficos. O centro revela a diferença.|Compare sides on the ears or charts. The center reveals the difference.|通过耳朵或图表比较左右声道。中间显示差异。|कानों या ग्राफ़ पर दोनों ओर की तुलना करें। बीच में अंतर दिखता है।|Compara los lados en las orejas o los gráficos. El centro revela la diferencia.|قارن الجانبين عبر الأذنين أو الرسمين. يكشف الوسط الفرق.
Sinal filtrado|Filtered signal|滤波信号|फ़िल्टर किया संकेत|Señal filtrada|إشارة مرشحة
Ouvindo agora|Listening now|正在收听|अभी सुन रहे हैं|Escuchando ahora|تستمع الآن
Frequências|Frequencies|频率|आवृत्तियाँ|Frecuencias|الترددات
Soltar seleção|Clear selection|取消选择|चयन हटाएँ|Soltar selección|إلغاء التحديد
Preparando o áudio…|Preparing audio…|正在准备音频…|ऑडियो तैयार हो रहा है…|Preparando audio…|جارٍ تجهيز الصوت…
Graves em destaque|Bass up front|低音突出|बास उभरता है|Graves en primer plano|الجهير في المقدمة
Som marcado|Distinct pulses|节奏鲜明|स्पष्ट ताल|Pulsos marcados|نبضات واضحة
Ouvir trecho|Listen to section|试听该段|हिस्सा सुनें|Escuchar tramo|استمع إلى المقطع
Montanha-russa|Roller coaster|过山车|रोलर कोस्टर|Montaña rusa|قطار الملاهي
Tela cheia|Full screen|全屏|पूरी स्क्रीन|Pantalla completa|ملء الشاشة
Montanha-russa em tela cheia|Full-screen roller coaster|全屏过山车|पूरी स्क्रीन पर रोलर कोस्टर|Montaña rusa a pantalla completa|قطار الملاهي بملء الشاشة
Voltar à Pista|Back to road|返回道路|रास्ते पर लौटें|Volver a la pista|العودة إلى المسار
Pista|Road|道路|रास्ता|Pista|المسار
Em cruzeiro|Cruising|平稳前行|सहज सफ़र|En marcha estable|سير هادئ
Pausa no som|Break in the sound|声音停顿|आवाज़ में ठहराव|Pausa en el sonido|توقّف الصوت
Mais peso|More weight|更厚重|ज़्यादा दम|Más peso|ثقل أكبر
Menos peso|Less weight|没那么厚重|कम दम|Menos peso|ثقل أقل
De volta com força|Back in full force|强势回归|दमदार वापसी|Vuelve con fuerza|عودة قوية
Som mais leve|Lighter sound|声音更轻盈|हल्की आवाज़|Sonido más ligero|صوت أخفّ
Mais movimento|More movement|动感更强|ज़्यादा हलचल|Más movimiento|حركة أكثر
Mais espaço|More space|间隔更大|ज़्यादा फ़ासला|Más espacio|مساحة أوسع
Mais brilho|Brighter sound|声音更明亮|ज़्यादा चमक|Más brillo|صوت أكثر إشراقًا
Som aveludado|Velvety sound|声音更柔润|मखमली आवाज़|Sonido aterciopelado|صوت مخملي
Som contínuo|Sustained sound|声音持续|लगातार आवाज़|Sonido continuo|صوت مستمر
Os graves quase somem. Repare nos sons curtos que continuam.|The bass nearly disappears. Notice the short sounds that carry on.|低音几乎消失了。留意还在响的短音。|बास लगभग ग़ायब हो जाता है। उन छोटी आवाज़ों पर ध्यान दें जो अब भी सुनाई देती हैं।|Los graves casi desaparecen. Fíjate en los sonidos breves que siguen.|يكاد الجهير يختفي. لاحظ الأصوات القصيرة التي ما زالت تُسمع.
Os graves recuam. Ouça como o som fica mais leve.|The bass fades. Hear how the sound gets lighter.|低音减弱了。听听声音怎么变得更轻盈。|बास कम हो जाता है। सुनें, आवाज़ कैसे हल्की हो जाती है।|Los graves bajan. Escucha cómo se aligera el sonido.|يخفّ الجهير. استمع كيف يصبح الصوت أخفّ.
Os graves voltam com força e a pista se alarga.|The bass comes back strong and the road widens.|低音强劲回归，道路随之变宽。|बास ज़ोर से लौटता है और रास्ता चौड़ा हो जाता है।|Los graves vuelven con fuerza y la pista se ensancha.|يعود الجهير بقوة ويتّسع المسار.
O som volta mais forte. Repare como os toques vêm mais juntos.|The sound gets stronger and the hits come closer together.|声音变强，敲击声也更密集。|आवाज़ ज़ोर पकड़ती है और थापों के बीच का फ़ासला घटता है।|El sonido cobra fuerza y los golpes se acercan.|يقوى الصوت وتتقارب الضربات.
A música ganha força. Ouça como o som enche o espaço.|The music builds. Hear how the sound fills the space.|音乐渐强。听听声音怎样充满整个空间。|संगीत ज़ोर पकड़ता है। सुनें, आवाज़ कैसे पूरी जगह भर देती है।|La música gana fuerza. Escucha cómo el sonido llena el espacio.|تقوى الموسيقى. استمع كيف يملأ الصوت المكان.
A música fica mais suave. Repare no que ainda dá para ouvir.|The music softens. Notice what you can still hear.|音乐变柔和了。留意还能听见什么。|संगीत नरम पड़ता है। ध्यान दें कि अब भी क्या सुनाई देता है।|La música se suaviza. Fíjate en lo que todavía se oye.|تهدأ الموسيقى. لاحظ ما لا يزال مسموعًا.
Entram mais sons curtos. Siga os traços na pista.|More short sounds come in. Follow the marks on the road.|短促的声音变多了。留意道路上的短线。|छोटी आवाज़ें बढ़ती हैं। रास्ते के निशानों को देखें।|Entran más sonidos breves. Sigue las marcas de la pista.|تزداد الأصوات القصيرة. اتبع علامات المسار.
Os toques se afastam. Ouça o espaço entre eles.|The hits spread out. Listen to the gaps between them.|敲击声变稀疏了。听听它们之间的空隙。|थापों के बीच फ़ासला बढ़ता है। उनके बीच के अंतराल पर ध्यान दें।|Los golpes se separan. Escucha el espacio entre ellos.|تتباعد الضربات. أصغِ إلى الفراغ بينها.
Os sons agudos se destacam mais neste trecho.|Higher sounds stand out more here.|这一段的高音更突出。|इस हिस्से में ऊँचे सुर ज़्यादा उभरते हैं।|Los agudos destacan más en este tramo.|تبرز الأصوات الحادّة أكثر في هذا المقطع.
Os sons agudos recuam e o som fica mais macio.|The highs fade and the sound gets softer.|高音减弱，声音更柔和了。|ऊँचे सुर कम हो जाते हैं और आवाज़ मुलायम हो जाती है।|Los agudos bajan y el sonido se vuelve más suave.|تخفّ الأصوات الحادّة ويصبح الصوت أنعم.
Os graves dão peso a este trecho. Veja como a pista fica larga.|The bass gives this section weight. Follow the wider stretch of road.|低音让这一段更厚重。沿着较宽的路段走。|बास इस हिस्से को दम देता है। रास्ते के चौड़े हिस्से पर ध्यान दें।|Los graves dan peso a este tramo. Sigue la parte más ancha de la pista.|يمنح الجهير هذا المقطع ثقلًا. اتبع الجزء الأعرض من المسار.
Repare na sequência de sons curtos marcados na pista.|Notice the string of short sounds marked on the road.|留意道路上标出的一串短音。|रास्ते पर निशानों से दिखाए गए छोटे-छोटे स्वरों पर ध्यान दें।|Fíjate en la serie de sonidos breves marcados en la pista.|لاحظ تتابع الأصوات القصيرة المعلّمة على المسار.
Ouça como o som se mantém, quase sem interrupções.|Hear how the sound holds, with hardly any new hits.|听听声音怎样持续，几乎没有新的敲击声。|सुनें, आवाज़ कैसे बनी रहती है और नई थापें लगभग सुनाई नहीं देतीं।|Escucha cómo se mantiene el sonido, casi sin nuevos golpes.|استمع كيف يستمرّ الصوت مع ضربات جديدة قليلة جدًا.
A música segue com intensidade parecida.|The music carries on at about the same intensity.|音乐的强度大致不变。|संगीत लगभग उसी ज़ोर से चलता रहता है।|La música sigue con una intensidad similar.|تستمرّ الموسيقى بالشدّة نفسها تقريبًا.
O som quase desaparece. A pista fica plana.|The sound nearly disappears. The road flattens out.|声音几乎消失，道路变平了。|आवाज़ लगभग ग़ायब हो जाती है। रास्ता समतल हो जाता है।|El sonido casi desaparece. La pista se aplana.|يكاد الصوت يختفي. يصبح المسار مستويًا.
Subida calma|Calm climb|平缓上坡|शांत चढ़ाई|Subida tranquila|صعود هادئ
Descida forte|Steep descent|陡坡下行|खड़ी ढलान|Descenso pronunciado|انحدار حاد
Largura · graves|Width · bass|宽度 · 低音|चौड़ाई · बास|Ancho · graves|العرض · الجهير
Traços · ataques|Marks · sound onsets|短线 · 声音起点|निशान · आवाज़ की शुरुआत|Marcas · inicio de sonidos|العلامات · بدايات الأصوات
Trecho anterior|Previous section|上一段|पिछला हिस्सा|Tramo anterior|المقطع السابق
Próximo trecho|Next section|下一段|अगला हिस्सा|Tramo siguiente|المقطع التالي
Acompanhar|Follow playback|跟随播放|प्लेबैक के साथ चलें|Seguir reproducción|تابع التشغيل
Trecho atual|Current section|当前段落|मौजूदा हिस्सा|Tramo actual|المقطع الحالي
Explorando|Exploring|浏览中|देख रहे हैं|Explorando|جارٍ الاستكشاف
Analisando a faixa…|Analyzing track…|正在分析曲目…|ट्रैक का विश्लेषण हो रहा है…|Analizando la pista de audio…|جارٍ تحليل المقطوعة…
Sem áudio neste intervalo|No audio in this interval|这段没有声音|इस हिस्से में आवाज़ नहीं है|Sin audio en este intervalo|لا صوت في هذه الفترة
Toque na pista para explorar|Tap the road to explore|轻触道路进行探索|देखने के लिए रास्ते पर टैप करें|Toca la pista para explorar|اضغط على المسار للاستكشاف
Acelerando|Accelerating|加速中|गति बढ़ रही है|Acelerando|تزداد السرعة
Desacelerando|Slowing down|减速中|गति घट रही है|Desacelerando|تتباطأ السرعة
Estável|Stable|稳定|स्थिर|Estable|مستقر
Tendência incerta|Uncertain trend|趋势不明|रुझान अस्पष्ट|Tendencia incierta|اتجاه غير واضح
Espectrograma|Spectrogram|频谱图|स्पेक्ट्रोग्राम|Espectrograma|مخطط الطيف
Log|Log|对数|लॉग|Log|لوغاريتمي
Mista|Mixed|混合|मिश्रित|Mixta|مختلط
Fase|Phase|相位|चरण|Fase|الطور
Anel|Ring|圆环|वलय|Anillo|الحلقة
Posição|Position|位置|स्थान|Posición|الموضع
Ordinal|Ordinal|顺序尺度|क्रमसूचक|Ordinal|ترتيبي
Relevo acumulado|Cumulative height|累积高度|संचयी ऊँचाई|Altura acumulada|ارتفاع تراكمي
Cor relativa|Relative color|相对颜色|सापेक्ष रंग|Color relativo|لون نسبي
Largura|Width|宽度|चौड़ाई|Ancho|العرض
Potência|Power|功率|शक्ति|Potencia|القدرة
Por bandas|By band|按频带|बैंड के अनुसार|Por bandas|حسب النطاق
Raiz quadrada|Square root|平方根|वर्गमूल|Raíz cuadrada|جذر تربيعي
Opacidade quadrática em dB|Opacity quadratic in dB|透明度随分贝值呈二次变化|dB के साथ द्विघात अपारदर्शिता|Opacidad cuadrática en dB|العتامة تربيعية بالديسيبل
Cada oitava ocupa o mesmo espaço. Os graves ganham detalhe.|Each octave gets equal space, revealing more bass detail.|每个八度占相同空间，更容易看清低频细节。|हर सप्तक को बराबर जगह मिलती है। बास का विवरण साफ़ दिखता है।|Cada octava ocupa el mismo espacio. Los graves ganan detalle.|لكل أوكتاف مساحة متساوية فتظهر تفاصيل الترددات المنخفضة.
Cada hertz ocupa o mesmo espaço. Os agudos ganham detalhe.|Each hertz gets equal space, revealing more treble detail.|每赫兹占相同空间，更容易看清高频细节。|हर हर्ट्ज़ को बराबर जगह मिलती है। ऊँचे सुरों का विवरण साफ़ दिखता है।|Cada hercio ocupa el mismo espacio. Los agudos ganan detalle.|لكل هرتز مساحة متساوية فتظهر تفاصيل الترددات العالية.
Batidas|Beats|节拍|बीट्स|Pulsos|النبضات
Cada triângulo marca uma batida estimada. Quanto mais próximos os triângulos, mais rápido o pulso.|Each triangle marks an estimated beat. Closer triangles mean a faster pulse.|每个三角形代表一个估计的节拍。三角形越密，节奏越快。|हर त्रिकोण एक अनुमानित बीट दिखाता है। त्रिकोण जितने पास होंगे, ताल उतनी तेज़ होगी।|Cada triángulo marca un pulso estimado. Cuanto más juntos están los triángulos, más rápido es el ritmo.|يمثّل كل مثلث نبضة تقديرية. كلما تقاربت المثلثات زادت سرعة النبض.
Transformada rápida de Fourier|Fast Fourier transform|快速傅里叶变换|फ़ास्ट फ़ूरियर ट्रांसफ़ॉर्म|Transformada rápida de Fourier|تحويل فورييه السريع
A FFT separa a onda e mede a força de cada frequência.|The FFT separates the wave into frequencies and measures the strength of each.|FFT 将波分解为不同频率并测量各频率的强度。|FFT तरंग को आवृत्तियों में बाँटकर हर आवृत्ति की ताकत मापता है।|La FFT separa la onda y mide la intensidad de cada frecuencia.|يفصل FFT الموجة إلى ترددات ويقيس قوة كل منها.
Neste exemplo, três frequências formam uma onda.|In this example, three frequencies form a wave.|本例中，三个频率组成一个波。|इस उदाहरण में तीन आवृत्तियाँ मिलकर एक तरंग बनाती हैं।|En este ejemplo, tres frecuencias forman una onda.|في هذا المثال، تشكل ثلاثة ترددات موجة واحدة.
Cada frequência cria um pico. As linhas anteriores recuam com o tempo.|Each frequency creates a peak. Earlier lines recede over time.|每个频率产生一个峰。先前的线条随时间向后移去。|हर आवृत्ति एक शिखर बनाती है। समय के साथ पिछली रेखाएँ पीछे जाती हैं।|Cada frecuencia crea un pico. Las líneas anteriores retroceden con el tiempo.|ينشئ كل تردد قمة. تتراجع الخطوط السابقة مع مرور الوقت.
Estatísticas|Statistics|统计数据|आँकड़े|Estadísticas|إحصاءات
Analisando…|Analyzing…|正在分析…|विश्लेषण हो रहा है…|Analizando…|جارٍ التحليل…
Abafado|Muffled|闷声|दबी आवाज़|Amortiguado|صوت مكتوم
Telefone|Telephone|电话|टेलीफ़ोन|Teléfono|هاتف
O filtro corta os agudos a partir de 650 Hz, como se a música viesse do outro lado da parede.|A 650 Hz low pass softens the sound as if it came through a wall.|650 Hz 的低通滤波器削弱高频，让音乐听起来像是隔墙传来的。|650 Hz का लो-पास फ़िल्टर ऊँची आवृत्तियाँ घटाता है, जिससे संगीत दीवार के पार से आता हुआ लगता है।|Un filtro de paso bajo a 650 Hz atenúa los agudos y hace que la música parezca llegar desde el otro lado de una pared.|يخفّف مرشّح تمرير منخفض عند 650 هرتز الترددات العالية، فتبدو الموسيقى كأنها تأتي من وراء جدار.
Só a faixa de 350 Hz a 3,4 kHz se destaca. A voz soa como numa chamada telefônica.|Filtering to 350 Hz–3.4 kHz gives voices the narrow sound of a phone call.|只突出 350 Hz 至 3.4 kHz 的频段，让人声听起来像电话通话。|350 Hz से 3.4 kHz तक की आवृत्तियाँ उभरती हैं, जिससे आवाज़ फ़ोन कॉल जैसी लगती है।|Al limitar la señal a la banda de 350 Hz a 3,4 kHz, la voz suena como en una llamada telefónica.|يبرز نطاق الترددات من 350 هرتز إلى 3.4 كيلوهرتز، فيبدو الصوت البشري كما في مكالمة هاتفية.
Banda larga|Full range|全频扬声器|फ़ुल-रेंज स्पीकर|Altavoz de rango completo|مكبّر صوت كامل النطاق
Subwoofer|Subwoofer|超低音扬声器|सबवूफ़र|Subwoofer|مكبّر صوت للترددات المنخفضة جدًا
Tweeter|Tweeter|高音扬声器|ट्वीटर|Tweeter|مكبّر صوت للترددات العالية
Qual alto-falante toca cada faixa?|Which speaker plays each band?|各频段分别由哪种扬声器播放？|कौन-सा स्पीकर कौन-सा बैंड बजाता है?|¿Qué altavoz reproduce cada banda?|أي مكبّر صوت يشغّل كل نطاق؟
O sub reforça os graves profundos e o tweeter, os agudos. Um falante comum de banda larga cobre boa parte dos três, com menos força nos extremos.|A subwoofer adds deep bass and a tweeter handles highs. A full-range speaker covers much of all three bands, with less power at the extremes.|超低音扬声器增强低频下端，高音扬声器负责高频。全频扬声器能覆盖三个频段的大部分，但在两端表现较弱。|सबवूफ़र गहरे बास को उभारता है और ट्वीटर ऊँची आवृत्तियाँ बजाता है। फ़ुल-रेंज स्पीकर तीनों बैंड का ज़्यादातर हिस्सा बजाता है, लेकिन दोनों सिरों पर कम असरदार होता है।|Un subwoofer refuerza los graves más profundos y un tweeter reproduce los agudos. Un altavoz de rango completo cubre buena parte de las tres bandas, con menos potencia en los extremos.|يعزّز مكبّر الترددات المنخفضة جدًا الجهير العميق، ويتولّى مكبّر الترددات العالية الأصوات الحادّة. يغطي مكبّر كامل النطاق معظم النطاقات الثلاثة، بأداء أضعف عند الطرفين.
O cone grande desloca mais ar para reproduzir os sons mais graves, como o peso do bumbo.|The large cone moves more air to reproduce deep bass, like the thump of a kick drum.|较大的音盆能推动更多空气，重现底鼓冲击声等深沉低音。|बड़ा कोन ज़्यादा हवा हिलाता है और किक ड्रम की धमक जैसे गहरे बास को बजाता है।|El cono grande desplaza más aire para reproducir los graves profundos, como el golpe del bombo.|يحرّك المخروط الكبير كمية أكبر من الهواء لإعادة إنتاج الجهير العميق، مثل دقّة الطبل الكبير.
Um falante de banda larga destaca vozes e também reproduz graves e agudos, com limites nos extremos.|A full-range speaker brings out voices and also plays lows and highs, with limits at the extremes.|全频扬声器突出人声，也能重现低音和高音，但在频谱两端表现有限。|फ़ुल-रेंज स्पीकर आवाज़ों को उभारता है और नीची व ऊँची आवृत्तियाँ भी बजाता है, लेकिन दोनों सिरों पर इसकी क्षमता सीमित होती है।|Un altavoz de rango completo destaca las voces y también reproduce graves y agudos, con límites en los extremos.|يبرز مكبّر الصوت كامل النطاق الأصوات البشرية ويعيد إنتاج الترددات المنخفضة والعالية، مع أداء محدود عند الطرفين.
O diafragma pequeno e leve vibra rapidamente para reproduzir pratos e consoantes.|A small, light diaphragm vibrates quickly to reproduce cymbals and consonants.|小巧轻盈的振膜快速振动，重现镲片声和辅音。|छोटा और हल्का डायफ़्राम तेज़ी से कंपन करके झाँझ और व्यंजनों की ध्वनियाँ बजाता है।|Un diafragma pequeño y ligero vibra rápidamente para reproducir platillos y consonantes.|يهتز غشاء صغير وخفيف بسرعة لإعادة إنتاج صوت الصنوج والحروف الساكنة.
Do som ao shader|Sound to Shader|从声音到着色器|ध्वनि से शेडर तक|Del sonido al shader|من الصوت إلى المُظلِّل
Onda|Wave|波形|तरंग|Onda|موجة
O som faz o ar vibrar.|Sound makes the air vibrate.|声音使空气振动。|ध्वनि हवा में कंपन पैदा करती है।|El sonido hace vibrar el aire.|يجعل الصوت الهواء يهتز.
A FFT separa a onda em frequências.|The FFT splits the wave into frequencies.|FFT 将波形分解为不同频率。|FFT तरंग को अलग-अलग आवृत्तियों में बाँटता है।|La FFT descompone la onda en frecuencias.|يفكّك تحويل فورييه السريع الموجة إلى تردداتها.
O shader dá altura a cada faixa e empurra o histórico para trás.|The shader raises each band and moves older peaks back.|着色器抬高各频段，并将较早的峰值推向后方。|शेडर हर बैंड को ऊँचाई देता है और पुरानी चोटियों को पीछे खिसकाता है।|El shader eleva cada banda y desplaza hacia atrás los picos anteriores.|يرفع المُظلِّل كل نطاق ويدفع القمم السابقة إلى الخلف.
Tempo|Time|时间|समय|Tiempo|الزمن
Amplitude|Amplitude|振幅|आयाम|Amplitud|السعة
Clique novamente ou fora do gráfico para voltar.|Click again or outside the plot to zoom out.|再次点击或点击图表外部可缩小。|ज़ूम घटाने के लिए दोबारा या ग्राफ़ के बाहर क्लिक करें।|Vuelve a hacer clic o haz clic fuera del gráfico para alejarte.|انقر مرة أخرى أو خارج الرسم للتصغير.
Aponte para Bumbo ou Voz para ouvir a faixa. Clique para aproximar.|Hover over Kick or Voice to hear that band. Click to zoom in.|将鼠标悬停在底鼓或人声上试听该频段。点击可放大。|वह बैंड सुनने के लिए किक या आवाज़ पर कर्सर रखें। ज़ूम करने के लिए क्लिक करें।|Pasa el cursor sobre Bombo o Voz para oír esa banda. Haz clic para ampliar.|مرّر المؤشر فوق الطبل الكبير أو الصوت البشري لسماع النطاق. انقر للتكبير.
Aponte para uma região ou clique para aproximar.|Hover over a region or click to zoom in.|将鼠标悬停在某个区域上，或点击放大。|किसी हिस्से पर कर्सर रखें या ज़ूम करने के लिए क्लिक करें।|Pasa el cursor por una zona o haz clic para ampliar.|مرّر المؤشر فوق منطقة أو انقر للتكبير.
A régua se inclina para o lado mais forte. O cobre mostra o que some em mono.|The ruler leans toward the louder side. Copper shows what disappears in mono.|标尺向声音较响的一侧倾斜。铜色表示转为单声道时消失的成分。|स्केल तेज़ आवाज़ वाली तरफ़ झुकता है। तांबे का रंग दिखाता है कि मोनो में क्या गायब होता है।|La regla se inclina hacia el lado más fuerte. El color cobre indica lo que desaparece en mono.|يميل المقياس نحو الجانب الأعلى صوتًا. ويبيّن اللون النحاسي ما يختفي في الوضع الأحادي.
Qualidade digital|Digital Quality|数字音质|डिजिटल ऑडियो की गुणवत्ता|Calidad digital|جودة الصوت الرقمي
Amostragem|Sampling|采样率|सैंपल दर|Frecuencia de muestreo|معدل أخذ العينات
Resolução|Resolution|位深度|बिट डेप्थ|Profundidad de bits|عمق البت
Cada ponto é uma medição da onda no tempo.|Each dot measures the wave at one instant.|每个点表示某一时刻的波形测量值。|हर बिंदु एक पल में तरंग की माप है।|Cada punto mide la onda en un instante.|كل نقطة قياس للموجة في لحظة.
Cada degrau amplia o salto entre níveis de volume gravados.|Each step magnifies the gap between recorded volume levels.|每级台阶放大了两个记录音量之间的差距。|हर सीढ़ी दो ध्वनि स्तरों का अंतर बढ़ाकर दिखाती है।|Cada escalón amplía el salto entre dos niveles de volumen.|كل درجة تكبّر الفرق بين مستويين للصوت.
Tom|Tone|音调|स्वर|Tono|نغمة
Clique para ouvir|Click to listen|点击试听|सुनने के लिए क्लिक करें|Haz clic para escuchar|انقر للاستماع
Deslize para ouvir|Slide to listen|滑动试听|सुनने के लिए सरकाएँ|Desliza para escuchar|مرّر للاستماع
Ouvir amostras|Hear samples|试听采样点|सैंपल सुनें|Escuchar muestras|استمع إلى العينات
Ouvir níveis de volume|Hear volume levels|试听音量等级|आवाज़ के स्तर सुनें|Escuchar niveles de volumen|استمع إلى مستويات الصوت
Fita|Tape|磁带|टेप|Cinta|شريط
Show ao vivo|Live music|现场音乐|लाइव संगीत|Música en vivo|موسيقى حية
Streaming normal|Normal streaming|普通音质串流|सामान्य स्ट्रीमिंग|Streaming normal|بث بجودة عادية
Streaming alto|High streaming|高音质串流|उच्च गुणवत्ता की स्ट्रीमिंग|Streaming de alta calidad|بث بجودة عالية
Streaming máximo|Very high streaming|超高音质串流|बेहद उच्च गुणवत्ता की स्ट्रीमिंग|Streaming de calidad muy alta|بث بجودة عالية جدًا
Simulação em PCM|PCM simulation|PCM 模拟|PCM सिमुलेशन|Simulación PCM|محاكاة PCM
Referência de captura|Recording example|录音示例|रिकॉर्डिंग का उदाहरण|Ejemplo de grabación|مثال على التسجيل
O som ao vivo não tem bits. Este ponto representa uma gravação.|Live sound has no bit depth. This point represents a recording.|现场声音没有位深度。这个点代表一段录音。|लाइव ध्वनि की कोई बिट डेप्थ नहीं होती। यह बिंदु एक रिकॉर्डिंग दिखाता है।|El sonido en vivo no tiene profundidad de bits. Este punto representa una grabación.|الصوت الحي لا عمق بت له. تمثّل هذه النقطة تسجيلًا.
A fita é analógica. O ponto simula uma cópia digital com faixa limitada.|Tape is analog. This point models a bandwidth-limited digital copy.|磁带是模拟介质。这个点模拟带宽有限的数字副本。|टेप एनालॉग होता है। यह बिंदु सीमित बैंडविड्थ वाली डिजिटल कॉपी दिखाता है।|La cinta es analógica. El punto simula una copia digital con ancho de banda limitado.|الشريط وسيط تناظري. تحاكي النقطة نسخة رقمية محدودة النطاق الترددي.
O tamanho usa a taxa de dados. A prévia aproxima a perda de agudos, sem codificar.|Size uses the data rate. The preview approximates treble loss without encoding.|文件大小根据数据速率计算。试听模拟高频损失，无需编码。|फ़ाइल का आकार डेटा दर से निकाला जाता है। प्रीव्यू बिना एन्कोडिंग के ऊँची आवृत्तियों की कमी का अंदाज़ देता है।|El tamaño se calcula con la tasa de datos. La vista previa aproxima la pérdida de agudos sin codificar el audio.|يُحسب الحجم وفق معدل البيانات. تحاكي المعاينة فقدان الترددات العالية دون ترميز.
PCM estéreo sem compressão|Uncompressed stereo PCM|未压缩立体声 PCM|बिना कम्प्रेशन का स्टीरियो PCM|PCM estéreo sin compresión|PCM استريو غير مضغوط
Passe para ouvir. Clique para manter.|Hover to listen. Click to keep.|悬停试听。点击可保留选择。|सुनने के लिए कर्सर रखें। चयन बनाए रखने के लिए क्लिक करें।|Pasa el cursor para escuchar. Haz clic para mantener la selección.|مرّر المؤشر للاستماع. انقر لتثبيت الاختيار.
Toque para ouvir e fixar.|Tap to listen and select.|轻触试听并选定。|सुनने और चुनने के लिए टैप करें।|Toca para escuchar y seleccionar.|اضغط للاستماع وتثبيت الاختيار.
Tamanho em 3 min|Size for 3 min|3 分钟的文件大小|3 मिनट का फ़ाइल आकार|Tamaño para 3 min|الحجم لمدة 3 دقائق
Limite do player|Player limit|播放器上限|प्लेयर की सीमा|Límite del reproductor|حدّ المشغّل
Precisão variável|Variable precision|可变精度|परिवर्ती परिशुद्धता|Precisión variable|دقة متغيرة
Degraus ampliados|Magnified steps|放大的阶梯|बढ़ाए गए चरण|Escalones ampliados|درجات مكبّرة
Capturas|Samples|采样点|नमूने|Muestras|عيّنات
Tom constante|Steady tone|恒定音调|स्थिर स्वर|Tono constante|نغمة ثابتة
Os pontos marcam as capturas do sinal.|Dots mark the sampled values.|圆点表示信号采样值。|बिंदु सिग्नल के नमूने दिखाते हैं।|Los puntos marcan las muestras de la señal.|تحدد النقاط عينات الإشارة.
Os degraus mostram os níveis disponíveis.|Steps show the available levels.|阶梯显示可用的电平。|सीढ़ियाँ उपलब्ध स्तर दिखाती हैं।|Los escalones muestran los niveles disponibles.|تُظهر الدرجات المستويات المتاحة.
Lupa do sinal|Signal magnifier|信号放大镜|सिग्नल आवर्धक|Lupa de señal|عدسة الإشارة
Fixar lupa|Pin lens|固定放大镜|लेंस स्थिर करें|Fijar lupa|ثبّت العدسة
Exemplo|Example|示例|उदाहरण|Ejemplo|مثال
Exemplos|Examples|示例|उदाहरण|Ejemplos|أمثلة
Soltar lupa|Release lens|释放放大镜|लेंस छोड़ें|Soltar lupa|حرّر العدسة
Sinal estimado|Estimated signal|估计信号|अनुमानित संकेत|Señal estimada|إشارة تقديرية
níveis|levels|级|स्तर|niveles|مستويات
Níveis|Levels|电平|स्तर|Niveles|المستويات
Perfis|Profiles|音效预设|प्रोफ़ाइल|Perfiles|الأنماط
Perfis de som|Sound profiles|音效预设|साउंड प्रोफ़ाइल|Perfiles de sonido|أنماط الصوت
Escolha uma opção e ouça a diferença.|Pick a profile to hear the difference.|选择预设，听听区别。|फ़र्क सुनने के लिए कोई विकल्प चुनें।|Elige una opción y escucha la diferencia.|اختر نمطًا لتسمع الفرق.
Ajustado|Adjusted|调整后|बदला हुआ|Ajustado|المعدّل
Desfazer|Undo|撤销|पूर्ववत करें|Deshacer|تراجع
Mais graves|More bass|增强低音|ज़्यादा बास|Más graves|جهير أقوى
Realçar a voz|Clear vocals|突出人声|आवाज़ उभारें|Resaltar la voz|إبراز الصوت
Sem reforços nem cortes.|No boosts or cuts.|不增强或削减频段。|कोई बढ़त या कटौती नहीं।|Sin realces ni recortes.|بلا تعزيز أو خفض.
Mais peso na batida e no baixo.|Give the beat and bass more punch.|让节拍和低音更有力。|बीट और बास में दम भरें।|Más fuerza en el ritmo y el bajo.|يقوّي الإيقاع والجهير.
Deixa as palavras mais claras.|Make words easier to hear.|让歌词更清晰。|शब्द साफ़ सुनें।|Las palabras se oyen más claras.|يجعل الكلمات أوضح.
Guitarras e bateria em destaque.|Bring out guitars and drums.|突出吉他和鼓声。|गिटार और ड्रम उभारें।|Destaca guitarras y batería.|يبرز الغيتار والطبول.
Destaca a voz e a melodia.|Bring out vocals and melody.|突出人声与旋律。|आवाज़ और धुन उभारें।|Destaca la voz y la melodía.|يبرز الغناء واللحن.
Baixo encorpado e pratos nítidos.|Full bass and crisp cymbals.|低音浑厚，镲声清晰。|भरपूर बास और साफ़ झाँझ।|Bajo con cuerpo y platos nítidos.|جهير غني وصنوج واضحة.
Você ouve o original. Selecione Ajustado para ouvir as mudanças.|You’re hearing the original. Select Adjusted to hear your changes.|正在播放原声。选择“调整后”来听取改动。|अभी मूल आवाज़ चल रही है। बदलाव सुनने के लिए “बदला हुआ” चुनें।|Estás oyendo el original. Elige Ajustado para oír los cambios.|تسمع الصوت الأصلي. اختر المعدّل لسماع التغييرات.
Equalizador personalizado. Escolher um perfil troca seus ajustes.|Custom EQ. Choosing a profile replaces your EQ settings.|已自定义均衡器。选择预设会替换当前均衡设置。|अपना ईक्यू लगा है। प्रोफ़ाइल चुनने पर ये सेटिंग बदल जाएँगी।|Ecualizador personalizado. Al elegir un perfil se reemplazan tus ajustes.|المعادل مخصّص. اختيار نمط يستبدل إعداداتك.
O volume geral baixou para evitar distorção.|Overall volume was lowered to prevent distortion.|已降低整体音量以防失真。|विकृति रोकने के लिए कुल आवाज़ घटाई गई।|El volumen general bajó para evitar distorsión.|انخفض مستوى الصوت العام لتفادي التشويه.
Arraste os pontos para ajustar. Toque para consultar.|Drag a point to adjust it. Tap to inspect.|拖动圆点调整，轻触查看。|बदलने के लिए बिंदु खींचें। देखने के लिए टैप करें।|Arrastra los puntos para ajustar. Toca para consultar.|اسحب النقاط للتعديل واضغط للاستعلام.
Equalizador|Equalizer|均衡器|इक्वलाइज़र|Ecualizador|معادل الترددات
Ambiente|Space|空间|जगह|Ambiente|المكان
Efeitos|Effects|音效|इफ़ेक्ट|Efectos|المؤثرات
Arraste os pontos para ajustar o ganho. Selecione uma frequência na base para comparar os níveis.|Drag the dots to adjust gain. Select a frequency along the bottom to compare levels.|拖动圆点调节增益。选择底部的频率来比较电平。|गेन बदलने के लिए बिंदु खींचें। स्तरों की तुलना के लिए नीचे कोई आवृत्ति चुनें।|Arrastra los puntos para ajustar la ganancia. Elige una frecuencia en la parte inferior para comparar los niveles.|اسحب النقاط لضبط الكسب. اختر ترددًا في الأسفل لمقارنة المستويات.
Evitar saturação|Prevent clipping|防止削波|क्लिपिंग रोकें|Evitar saturación|منع القصّ
Entrada e saída|Input and output|输入与输出|इनपुट और आउटपुट|Entrada y salida|الدخل والخرج
Pode saturar|Clipping possible|可能削波|क्लिपिंग संभव है|Puede saturar|قد يحدث قصّ
Sem proteção, os picos acima de 0 dBFS são cortados e o som pode distorcer.|Without protection, peaks above 0 dBFS are clipped and the sound can distort.|关闭保护时，超过 0 dBFS 的峰值会被削平，声音可能失真。|सुरक्षा बंद होने पर 0 dBFS से ऊपर के शिखर कट जाते हैं और आवाज़ बिगड़ सकती है।|Sin protección, los picos que superan 0 dBFS se recortan y el sonido puede distorsionarse.|من دون حماية تُقصّ القمم التي تتجاوز 0 dBFS وقد يتشوّه الصوت.
Compensação geral|Overall trim|整体增益补偿|कुल भरपाई|Compensación global|التعويض العام
Em 16 kHz, o filtro aplica metade do ganho em dB. A compensação reduz o nível de todas as frequências.|At 16 kHz, the filter applies half the gain in dB. Overall trim lowers every frequency.|在 16 kHz 处，滤波器施加设定分贝增益的一半。整体增益补偿会降低所有频率的电平。|16 kHz पर फ़िल्टर तय गेन का आधा dB लागू करता है। भरपाई से सभी आवृत्तियों का स्तर घटता है।|A 16 kHz, el filtro aplica la mitad de la ganancia en dB. La compensación reduce el nivel de todas las frecuencias.|عند 16 kHz يطبّق المرشّح نصف الكسب بالديسيبل. ويخفّض التعويض مستوى جميع الترددات.
Mostrar entrada e saída|Show input and output|显示输入与输出|इनपुट और आउटपुट दिखाएँ|Mostrar entrada y salida|عرض الدخل والخرج
Ocultar o player e ampliar o Estúdio|Hide player and expand Studio|隐藏播放器，展开工作室|प्लेयर छिपाकर स्टूडियो बड़ा करें|Ocultar el reproductor y ampliar el estudio|إخفاء المشغّل وتوسيع الاستوديو
Ambiente e efeitos|Space and effects|空间与音效|जगह और इफ़ेक्ट|Ambiente y efectos|المكان والمؤثرات
Voltar ao equalizador|Back to equalizer|返回均衡器|इक्वलाइज़र पर लौटें|Volver al ecualizador|العودة إلى معادل الترددات
Escolha um perfil ou arraste os pontos. Suba para reforçar, desça para reduzir. Em 0 dB, o som não muda.|Pick a preset or drag the dots. Move up to boost or down to cut. At 0 dB the sound stays the same.|选择预设或拖动圆点。上移增强，下移减弱。0 dB 表示不变。|कोई प्रीसेट चुनें या बिंदु खींचें। ऊपर से आवाज़ बढ़ती है और नीचे से घटती है। 0 dB पर कोई बदलाव नहीं होता।|Elige un perfil o arrastra los puntos. Sube para realzar y baja para atenuar. A 0 dB el sonido no cambia.|اختر إعدادًا أو اسحب النقاط لأعلى لزيادة الصوت أو لأسفل لتخفيفه. عند 0 dB يبقى الصوت كما هو.
Arraste para cima para reforçar ou para baixo para reduzir.|Drag up to boost or down to cut.|向上拖动增强，向下拖动减弱。|बढ़ाने के लिए ऊपर या घटाने के लिए नीचे खींचें।|Arrastra hacia arriba para realzar o hacia abajo para atenuar.|اسحب لأعلى لزيادة الصوت أو لأسفل لتخفيفه.
Som direto, sem reverberação.|Direct sound with no reverb.|直达声，无混响。|बिना गूँज के सीधी आवाज़।|Sonido directo, sin reverberación.|صوت مباشر بلا صدى.
Reflexos curtos de uma sala pequena.|Short reflections in a small room.|小房间里的短促反射声。|छोटे कमरे की हल्की गूँज।|Reflejos breves de una sala pequeña.|انعكاسات قصيرة في غرفة صغيرة.
O som se espalha e dura mais 1,9 s.|Sound spreads out and trails off over 1.9 s.|声音扩散，余响持续 1.9 秒。|आवाज़ फैलती है और 1.9 सेकंड तक गूँजती है।|El sonido se expande y se prolonga 1,9 s.|ينتشر الصوت ويتلاشى خلال 1.9 ثانية.
O som parece distante e reverbera por 3,1 s.|Sound feels distant and rings out for 3.1 s.|声音仿佛来自远处，混响持续 3.1 秒。|आवाज़ दूर से आती लगती है और 3.1 सेकंड तक गूँजती है।|El sonido parece lejano y reverbera durante 3,1 s.|يبدو الصوت بعيدًا ويتردّد لمدة 3.1 ثانية.
Combine os efeitos que quiser.|Mix and match effects.|可叠加多种音效。|कई इफ़ेक्ट एक साथ आज़माएँ।|Combina los efectos que quieras.|يمكنك الجمع بين عدة مؤثرات.
Repete o som três vezes, cada vez mais baixo.|Adds three echoes that fade away.|重复三次，声音逐渐减弱。|आवाज़ तीन बार दोहरती है और हर बार धीमी होती जाती है।|Repite el sonido tres veces, cada vez más bajo.|يكرّر الصوت ثلاث مرات ويخفت في كل مرة.
Suaviza os agudos acima de 1,8 kHz.|Softens highs above 1.8 kHz.|减弱 1.8 kHz 以上的高音。|1.8 kHz से ऊपर के सुर धीमे करता है।|Atenúa los agudos por encima de 1,8 kHz.|يخفّف الترددات الأعلى من 1.8 kHz.
Parece que o som vem de trás da parede.|Makes sound seem to come through a wall.|声音听起来像是隔墙传来的。|आवाज़ दीवार के पार से आती लगती है।|El sonido parece venir de detrás de una pared.|كأن الصوت يأتي من خلف جدار.
Simula o som de uma ligação.|Makes it sound like a phone call.|模拟电话通话的声音。|फ़ोन कॉल जैसी आवाज़।|Simula el sonido de una llamada.|يحاكي صوت مكالمة هاتفية.
Personalizado|Custom|自定义|कस्टम|Personalizado|مخصّص
Neutro|Flat|平直|फ़्लैट|Plano|مسطّح
Balanço|Balance|平衡|संतुलन|Balance|التوازن
Corpo|Body|厚度|भराव|Cuerpo|الامتلاء
Presença|Presence|临场感|उपस्थिति|Presencia|الحضور
Eco|Echo|回声|गूँज|Eco|صدى
Passa-baixas|Low pass|低通|लो-पास|Paso bajo|تمرير منخفض
Arraste um ponto para cima para destacar uma faixa ou para baixo para suavizá-la. Em 0 dB, o ajuste é neutro.|Drag a point up to boost a band or down to soften it. At 0 dB, the adjustment is neutral.|向上拖动控制点可增强频段，向下可减弱。0 dB 时调整为中性。|बैंड को उभारने के लिए बिंदु ऊपर खींचें या नरम करने के लिए नीचे। 0 dB पर बदलाव नहीं होता।|Arrastra un punto hacia arriba para realzar una banda o hacia abajo para suavizarla. A 0 dB, el ajuste es neutro.|اسحب نقطة لأعلى لتعزيز نطاق أو لأسفل لتخفيفه. عند 0 ديسيبل يكون الضبط محايدًا.
Em 0 dB, este ponto não altera a faixa.|At 0 dB, this slider leaves the band unchanged.|在 0 dB 时，此滑块不会改变频段。|0 dB पर यह स्लाइडर बैंड को नहीं बदलता।|A 0 dB, este control no altera la banda.|عند 0 ديسيبل لا يغير هذا المنزلق النطاق.
O grave mais profundo ganha força.|The deepest bass gains strength.|最深的低频更有力。|सबसे गहरा बास मजबूत होता है।|Los graves más profundos ganan fuerza.|تزداد قوة أعمق الترددات المنخفضة.
O grave mais profundo fica mais discreto.|The deepest bass becomes more subdued.|最深的低频更柔和。|सबसे गहरा बास हल्का होता है।|Los graves más profundos se suavizan.|تصبح أعمق الترددات المنخفضة أهدأ.
O bumbo e o baixo ganham impacto.|The kick and bass gain punch.|底鼓和贝斯更有冲击力。|किक और बास का असर बढ़ता है।|El bombo y el bajo ganan impacto.|تزداد قوة ركلة الطبل والباس.
O bumbo e o baixo perdem impacto.|The kick and bass lose punch.|底鼓和贝斯的冲击力减弱。|किक और बास का असर घटता है।|El bombo y el bajo pierden impacto.|تضعف قوة ركلة الطبل والباس.
As notas graves ficam mais encorpadas.|Low notes sound fuller.|低音音符更饱满。|नीचे के सुर भरपूर लगते हैं।|Las notas graves suenan más llenas.|تبدو النغمات المنخفضة أكثر امتلاءً.
As notas graves ficam mais leves.|Low notes sound lighter.|低音音符更轻。|नीचे के सुर हल्के लगते हैं।|Las notas graves suenan más ligeras.|تبدو النغمات المنخفضة أخف.
O piano e as guitarras soam mais cheios.|Piano and guitars sound fuller.|钢琴和吉他听起来更饱满。|पियानो और गिटार अधिक भरे हुए लगते हैं।|El piano y las guitarras suenan más llenos.|يبدو البيانو والغيتار أكثر امتلاءً.
O piano e as guitarras perdem um pouco de corpo.|Piano and guitars lose a little body.|钢琴和吉他的厚实感略减。|पियानो और गिटार का भराव थोड़ा घटता है।|El piano y las guitarras pierden algo de cuerpo.|يفقد البيانو والغيتار قليلًا من الامتلاء.
Vozes e violões ganham corpo.|Vocals and acoustic guitars gain body.|人声和原声吉他更饱满。|आवाज़ों और अकूस्टिक गिटार में भराव बढ़ता है।|Las voces y las guitarras acústicas ganan cuerpo.|تزداد الأصوات البشرية والغيتارات الصوتية امتلاءً.
Vozes e violões soam mais finos.|Vocals and acoustic guitars sound thinner.|人声和原声吉他听起来更单薄。|आवाज़ें और अकूस्टिक गिटार पतले लगते हैं।|Las voces y las guitarras acústicas suenan más delgadas.|تبدو الأصوات البشرية والغيتارات الصوتية أنحف.
A voz se destaca entre os instrumentos.|The vocal stands out among the instruments.|人声在乐器中更突出。|वाद्यों के बीच गायक की आवाज़ उभरती है।|La voz destaca entre los instrumentos.|يبرز الصوت بين الآلات.
A voz recua na mistura.|The vocal recedes in the mix.|人声在混音中退后。|मिक्स में आवाज़ पीछे जाती है।|La voz se retrasa en la mezcla.|يتراجع الصوت في المزيج.
As palavras ficam mais nítidas.|Words become clearer.|歌词更清晰。|शब्द अधिक साफ़ होते हैं।|Las palabras se entienden mejor.|تصبح الكلمات أوضح.
As palavras podem ficar menos nítidas.|Words may become less clear.|歌词可能变得不够清晰。|शब्द कम साफ़ हो सकते हैं।|Las palabras pueden perder claridad.|قد تصبح الكلمات أقل وضوحًا.
A palhetada e a batida da caixa ficam mais marcadas.|Picking and snare hits stand out more.|拨弦和军鼓敲击更突出。|तार छेड़ने और स्नेयर की चोटें उभरती हैं।|El punteo y los golpes de caja destacan más.|تبرز نقرات الأوتار وضربات الطبل الجانبي أكثر.
A palhetada e a batida da caixa ficam mais suaves.|Picking and snare hits soften.|拨弦和军鼓敲击更柔和。|तार छेड़ने और स्नेयर की चोटें नरम पड़ती हैं।|El punteo y los golpes de caja se suavizan.|تلين نقرات الأوتار وضربات الطبل الجانبي.
Os pratos e os sons de “s” se destacam.|Cymbals and s sounds stand out.|镲声和“s”音更突出。|झाँझ और “s” की ध्वनियाँ उभरती हैं।|Los platillos y los sonidos de “s” destacan.|تبرز الصنوج وأصوات «س».
Os pratos e os sons de “s” ficam mais suaves.|Cymbals and s sounds soften.|镲声和“s”音更柔和。|झाँझ और “s” की ध्वनियाँ नरम पड़ती हैं।|Los platillos y los sonidos de “s” se suavizan.|تلين الصنوج وأصوات «س».
Os agudos ganham brilho e sensação de espaço.|Highs gain sparkle and space.|高频更明亮，空间感更强。|ऊँचे सुरों में चमक और खुलापन बढ़ता है।|Los agudos ganan brillo y sensación de espacio.|تكتسب الترددات العالية بريقًا وإحساسًا بالفضاء.
Os agudos perdem um pouco de brilho.|Highs lose a little sparkle.|高频的亮度略减。|ऊँचे सुरों की चमक थोड़ी घटती है।|Los agudos pierden algo de brillo.|تفقد الترددات العالية قليلًا من بريقها.
Tudo no máximo. A compensação reduz o nível geral e a música pode até soar mais baixa.|Everything at maximum. Trim lowers the overall level and the music may even sound quieter.|全部调到最大。增益补偿会降低整体电平，音乐甚至可能听起来更轻。|सब अधिकतम पर हैं। भरपाई कुल स्तर घटाती है और संगीत धीमा भी लग सकता है।|Todo al máximo. La compensación baja el nivel general y la música puede sonar más baja.|كل شيء عند الحد الأقصى. يخفض التعويض المستوى العام وقد تبدو الموسيقى أخفض.
Tudo no mínimo. A música fica bem mais baixa, mas continua audível.|Everything at minimum. The music gets much quieter but remains audible.|全部调到最小。音乐明显变轻，但仍能听见。|सब न्यूनतम पर हैं। संगीत बहुत धीमा हो जाता है, पर सुनाई देता है।|Todo al mínimo. La música baja mucho, pero sigue siendo audible.|كل شيء عند الحد الأدنى. تصبح الموسيقى أخفض بكثير لكنها تظل مسموعة.
Com todos os pontos acima de zero, a compensação reduz o nível geral. O timbre também muda.|With all sliders above zero, Trim lowers the overall level. The tone also changes.|所有滑块高于零时，增益补偿会降低整体电平。音色也会改变。|सभी स्लाइडर शून्य से ऊपर हों तो भरपाई कुल स्तर घटाती है। स्वर भी बदलता है।|Con todos los controles sobre cero, la compensación baja el nivel general. El timbre también cambia.|عندما تكون كل المنزلقات فوق الصفر، يخفض التعويض المستوى العام. وتتغير النبرة أيضًا.
Com todos os pontos abaixo de zero, a música perde volume e o timbre muda.|With all sliders below zero, the music gets quieter and the tone changes.|所有滑块低于零时，音乐变轻，音色也会改变。|सभी स्लाइडर शून्य से नीचे हों तो संगीत धीमा होता है और स्वर बदलता है।|Con todos los controles bajo cero, la música baja y el timbre cambia.|عندما تكون كل المنزلقات تحت الصفر، تنخفض شدة الموسيقى وتتغير النبرة.
A compensação reduz o nível geral. A diferença medida já inclui essa redução.|Trim lowers the overall level. The measured difference already includes that reduction.|增益补偿会降低整体电平，测得的差值已包含这部分衰减。|भरपाई कुल स्तर घटाती है। मापे गए अंतर में यह कमी शामिल है।|La compensación baja el nivel general. La diferencia medida ya incluye esa reducción.|يخفض التعويض المستوى العام. يشمل الفرق المقاس هذا الخفض.
Graves e agudos em destaque, com os médios mais recuados.|Lows and highs stand out, with mids pulled back.|低频和高频突出，中频较弱。|नीचे और ऊँचे सुर उभरते हैं, बीच के सुर पीछे रहते हैं।|Graves y agudos destacan, con los medios más bajos.|تبرز الترددات المنخفضة والعالية وتتراجع المتوسطة.
Mais peso no bumbo e nas notas graves do baixo.|More weight in the kick and low bass notes.|底鼓和贝斯低音更有分量。|किक और बास के निचले सुरों में वजन बढ़ता है।|Más peso en el bombo y las notas graves del bajo.|ثقل أكبر لركلة الطبل ونغمات الباس المنخفضة.
Vozes e melodias ganham destaque sobre os graves.|Vocals and melodies stand out over the bass.|人声和旋律比低频更突出。|आवाज़ें और धुनें बास से ऊपर उभरती हैं।|Las voces y melodías destacan sobre los graves.|تبرز الأصوات والألحان فوق الترددات المنخفضة.
Menos graves e mais clareza nas palavras.|Less bass and clearer words.|低频更少，歌词更清晰。|बास कम और शब्द अधिक साफ़।|Menos graves y más claridad en las palabras.|ترددات منخفضة أقل وكلمات أوضح.
O contrabaixo ganha corpo e os pratos ganham brilho.|The bass gains body and cymbals gain sparkle.|贝斯更饱满，镲声更明亮。|बास में भराव और झाँझ में चमक बढ़ती है।|El bajo gana cuerpo y los platillos ganan brillo.|يصبح الباس أكثر امتلاءً والصنوج أكثر بريقًا.
Você ouve o original. Os ajustes estão guardados.|You hear the original. Your adjustments are saved.|你听到的是原声。调整已保存。|आप मूल संगीत सुन रहे हैं। बदलाव सहेजे गए हैं।|Escuchas el original. Los ajustes están guardados.|تسمع الصوت الأصلي. حُفظت تعديلاتك.
Peso do bumbo e do baixo.|Weight of the kick and bass.|底鼓和贝斯的厚重感。|किक और बास का वज़न।|Peso del bombo y el bajo.|ثقل الطبل الكبير والباس.
Calor da caixa, do piano e das guitarras.|Warmth of the snare, piano and guitars.|军鼓、钢琴和吉他的温暖感。|स्नेयर, पियानो और गिटार की गर्माहट।|Calidez de la caja, el piano y las guitarras.|دفء الطبل الصغير والبيانو والغيتارات.
Definição das vozes e dos instrumentos.|Definition of voices and instruments.|人声和乐器的清晰度。|आवाज़ों और वाद्ययंत्रों की स्पष्टता।|Definición de las voces y los instrumentos.|وضوح الأصوات البشرية والآلات.
Ataque das cordas e clareza das palavras.|String attack and clarity of words.|弦乐的起音和吐字的清晰度。|तारों की शुरुआती चोट और शब्दों की स्पष्टता।|Ataque de las cuerdas y claridad de las palabras.|بداية صوت الأوتار ووضوح الكلمات.
Ar dos pratos e das consoantes.|Air in cymbals and consonants.|镲片和辅音的空气感。|झाँझ और व्यंजनों की हवादार चमक।|Aire de los platillos y las consonantes.|خفة الترددات العالية في الصنوج والحروف الساكنة.
Três repetições a cada 260 ms ficam mais fracas e criam distância.|Three fading repeats spaced 260 ms apart create distance.|三次回声间隔 260 毫秒，逐渐减弱，营造距离感。|260 मिलीसेकंड के अंतर पर तीन बार लौटती आवाज़ धीरे-धीरे धीमी पड़ती है और दूरी का एहसास देती है।|Tres repeticiones cada vez más débiles, separadas por 260 ms, crean sensación de distancia.|تتلاشى ثلاثة تكرارات تفصل بينها 260 مللي ثانية، فتمنح إحساسًا بالمسافة.
Um filtro atenua os agudos acima de 1,8 kHz. O som fica abafado.|A filter rolls off highs above 1.8 kHz for a muffled sound.|滤波器衰减 1.8 kHz 以上的高频，让声音听起来发闷。|फ़िल्टर 1.8 kHz से ऊपर की आवृत्तियाँ घटाता है, जिससे आवाज़ दबी हुई लगती है।|Un filtro atenúa los agudos por encima de 1,8 kHz y apaga el sonido.|يخفّف مرشّح الترددات العالية فوق 1.8 كيلوهرتز، فيصبح الصوت مكتومًا.
Reflexões curtas por convolução aproximam o som de uma sala pequena.|Short reflections from convolution give the sound a small-room feel.|卷积产生短时反射，让声音像在小房间里一样。|कन्वोल्यूशन से बने छोटे ध्वनि परावर्तन छोटे कमरे जैसा एहसास देते हैं।|Las reflexiones breves por convolución dan la sensación de una sala pequeña.|تولّد عملية الالتفاف انعكاسات قصيرة تجعل الصوت يبدو آتيًا من غرفة صغيرة.
A convolução espalha reflexões por 1,9 s para dar sensação de espaço.|Convolution spreads reflections over 1.9 s for a spacious feel.|卷积将反射分布在 1.9 秒内，营造宽阔的空间感。|कन्वोल्यूशन ध्वनि परावर्तनों को 1.9 सेकंड में फैलाकर खुली जगह का एहसास देता है।|La convolución extiende las reflexiones a lo largo de 1,9 s para dar sensación de amplitud.|توزّع عملية الالتفاف الانعكاسات على مدى 1.9 ثانية لتمنح إحساسًا بالاتساع.
Reflexões tardias com cauda de 3,1 s simulam a distância de um estádio.|Late reflections with a 3.1 s tail suggest a distant stadium.|延迟反射带有 3.1 秒的余响，模拟体育场中的远距离听感。|3.1 सेकंड तक गूँजने वाले देर से लौटते परावर्तन स्टेडियम में दूर से आती आवाज़ का एहसास देते हैं।|Las reflexiones tardías con una cola de 3,1 s evocan la distancia de un estadio.|توحي الانعكاسات المتأخرة التي يتلاشى صداها خلال 3.1 ثانية بالمسافة في ملعب.
Sem reflexões. A fonte parece mais próxima.|No added reflections. The source feels closer.|不添加反射，声源听起来更近。|कोई परावर्तन नहीं जोड़ा गया। ध्वनि स्रोत ज़्यादा पास लगता है।|Sin reflexiones añadidas. La fuente parece más cercana.|دون انعكاسات مضافة. يبدو مصدر الصوت أقرب.
Este visual precisa de WebGL 2|This visual needs WebGL 2|此视觉效果需要 WebGL 2|इस दृश्य के लिए WebGL 2 चाहिए|Este visual necesita WebGL 2|يتطلب هذا المؤثر المرئي WebGL 2
Float 32|32-bit float|32 位浮点|32-बिट फ़्लोट|Flotante de 32 bits|فاصلة عائمة 32 بت
ARQUIVO|FILE|文件|फ़ाइल|ARCHIVO|ملف
EXEMPLO|EXAMPLE|示例|उदाहरण|EJEMPLO|مثال
PRÉVIA|PREVIEW|预览|झलक|VISTA PREVIA|معاينة
AO VIVO|LIVE|实时|लाइव|EN VIVO|مباشر
Lendo PCM…|Reading PCM…|读取 PCM…|PCM पढ़ रहे हैं…|Leyendo PCM…|قراءة PCM…
Análise indisponível|Analysis unavailable|无法分析|विश्लेषण उपलब्ध नहीं|Análisis no disponible|التحليل غير متاح
Perfil completo|Analysis complete|分析完成|विश्लेषण पूरा|Análisis completo|اكتمل التحليل
Aguardando PCM|Waiting for PCM|等候 PCM|PCM की प्रतीक्षा|Esperando PCM|بانتظار PCM
Pausa|Paused|已暂停|रुका हुआ|En pausa|متوقف مؤقتًا
PCM indisponível|PCM unavailable|PCM 不可用|PCM उपलब्ध नहीं|PCM no disponible|PCM غير متاح
Ao vivo|Live|实时|लाइव|En vivo|مباشر
Sem PCM contínuo|PCM interrupted|PCM 中断|PCM में रुकावट|PCM interrumpido|انقطع تدفق PCM
Espectro|Spectrum|频谱|स्पेक्ट्रम|Espectro|الطيف
Ritmo|Rhythm|节奏|लय|Ritmo|الإيقاع
Estéreo|Stereo|立体声|स्टीरियो|Estéreo|ستيريو
Graves|Bass|低频|बास|Graves|الجهير
Médios|Mids|中频|मध्य|Medios|الوسطى
Agudos|Treble|高频|ऊँचे|Agudos|الحادة
Peso do bumbo|Kick drum thump|底鼓的重击|किक की धमक|Golpe del bombo|وقع الطبل الكبير
Som da voz|Singing voice|人声|गायन|Sonido de la voz|صوت الغناء
Brilho dos pratos|Cymbal shimmer|镲片的亮音|झांझ की झंकार|Brillo de platos|رنين الصنج
Bumbo|Kick|底鼓|किक ड्रम|Bombo|الطبل الكبير
Caixa|Snare|军鼓|स्नेयर|Caja|الطبل الصغير
Voz|Voice|人声|आवाज़|Voz|الصوت البشري
Brilho|Brilliance|明亮度|चमक|Brillo|البريق
Oitavas|Octaves|八度|सप्तक|Octavas|أوكتافات
Linear|Linear|线性|रैखिक|Lineal|خطّي
Três Lás|Three A notes|三个 A|तीन A|Tres notas La|ثلاث نغمات A
agora|now|现在|अभी|ahora|الآن
Mono  ·  1 canal|Mono  ·  1 channel|单声道|मोनो  ·  1 चैनल|Mono  ·  1 canal|أحادي  ·  قناة واحدة
Esquerda|Left|左|बायाँ|Izquierda|يسار
Direita|Right|右|दायाँ|Derecha|يمين
Diferença|Difference|差分|अंतर|Diferencia|الفرق
Frequência|Frequency|频率|आवृत्ति|Frecuencia|التردد
Intensidade|Level|电平|स्तर|Nivel|المستوى
Captura  ·  sem retorno|Input only|仅输入|सिर्फ़ इनपुट|Solo entrada|إدخال فقط
Pulso incerto|Pulse unclear|节拍不明|ताल अस्पष्ट|Pulso incierto|نبض غير مؤكد
batidas/s|beats/s|拍/秒|बीट/सेकंड|pulsos/s|نبضة/ث
ms / batida|ms / beat|毫秒/拍|ms / बीट|ms / pulso|ms لكل نبضة
confiança|confidence|置信度|भरोसा|confianza|الثقة
Ataques|Onsets|起音|शुरुआत|Ataques|البدايات
Mostrar sons fracos|Show quiet sounds|显示弱音|धीमी आवाज़ें दिखाएँ|Mostrar sonidos suaves|إظهار الأصوات الخافتة
Só sons fortes|Loud sounds only|只显示强音|सिर्फ़ तेज़ आवाज़ें|Solo sonidos fuertes|الأصوات العالية فقط
Detalhe  −78 dB|Detail  −78 dB|细节  −78 dB|बारीकी  −78 dB|Detalle  −78 dB|تفاصيل  −78 dB
Contraste  −48 dB|Contrast  −48 dB|对比  −48 dB|कंट्रास्ट  −48 dB|Contraste  −48 dB|تباين  −48 dB
Mediana|Median|中位数|माध्यिका|Mediana|الوسيط
Vários picos|Several peaks|多个峰|कई शिखर|Varios picos|قمم متعددة
Sem pico claro|No clear peak|无明显峰值|शिखर अस्पष्ट|Sin pico claro|لا قمة واضحة
Filtro|Filter|滤波|फ़िल्टर|Filtro|مرشح
Picos|Peaks|峰值|शिखर|Picos|القمم
Energia dos picos  ·  Dó4 a Si7|Peak energy  ·  C4 to B7|峰值能量  ·  C4 到 B7|शिखरों की ऊर्जा  ·  C4 से B7|Energía de picos  ·  Do4 a Si7|طاقة القمم  ·  C4 إلى B7
Tocar exemplo|Play example|播放示例|उदाहरण सुनें|Oír ejemplo|تشغيل المثال
Remover seleção|Clear selection|清除选择|चयन हटाएँ|Quitar selección|إلغاء التحديد
Ouvir todas|Hear all|全部播放|सभी सुनें|Oír todas|سماع الكل
Filtrar grupo|Filter group|筛选音组|सुर छाँटें|Filtrar grupo|عزل المجموعة
Análise  ·  sem retorno|Analysis only|仅分析|सिर्फ़ विश्लेषण|Solo análisis|تحليل فقط
Anel  ·  250 ms|Ring  ·  250 ms|外圈  ·  250 ms|घेरा  ·  250 ms|Anillo  ·  250 ms|الحلقة  ·  250 ms
Últimos 8 ataques|Last 8 onsets|最近 8 次起音|पिछली 8 शुरुआत|Últimos 8 ataques|آخر 8 بدايات
Análise da entrada|Input analysis|输入分析|इनपुट का विश्लेषण|Análisis de entrada|تحليل المدخل
Ver oitavas|Show octave scale|看八度|सप्तक देखें|Ver octavas|أوكتافات
Ver linear|Show linear scale|看线性|रैखिक देखें|Ver escala lineal|عرض المقياس الخطي
1 canal|1 channel|单声道|1 चैनल|1 canal|قناة واحدة
Silêncio|Silence|静音|मौन|Silencio|صمت
Menor correlação|Lowest correlation|最低相关性|न्यूनतम सहसंबंध|Correlación mínima|أدنى ارتباط
Menor retenção|Least retained|保留最少|सबसे कम बचा|Retención mínima|أقل احتفاظ
Maior diferença|Largest difference|最大差值|सबसे बड़ा अंतर|Diferencia máxima|أكبر فرق
Últimos|Last|最近|पिछले|Últimos|آخر
Histórico|History|历史|इतिहास|Historial|السجل
Total|Total|全部|कुल|Total|الكل
Acumulado|Cumulative|累计|संचयी|Acumulado|تراكمي
Entrada original|Original input|原始输入|मूल इनपुट|Entrada original|المدخل الأصلي
Nível RMS|RMS level|RMS 电平|RMS स्तर|Nivel RMS|مستوى RMS
Pico|Peak|峰值|शिखर|Pico|الذروة
Fator de crista|Crest factor|峰值因数|क्रेस्ट फ़ैक्टर|Factor de cresta|عامل القمة
Centroide|Centroid|频谱重心|स्पेक्ट्रम केंद्र|Centroide|مركز الطيف
Limite de 85%|85% roll-off|85% 截止点|85% सीमा|Límite del 85%|حد 85%
Intervalo|Interval|间隔|अंतराल|Intervalo|الفاصل
Correlação|Correlation|相关性|सहसंबंध|Correlación|الارتباط
Soma mono|Mono sum|单声道合成|मोनो योग|Suma mono|المجموع الأحادي
← Níveis|← Levels|← 电平|← स्तर|← Niveles|المستويات ←
Mais medidas →|More metrics →|更多指标 →|और माप →|Más medidas →|قياسات أخرى →
Medida|Measure|指标|माप|Medida|القياس
Último segundo|Last second|最近 1 秒|पिछला सेकंड|Último segundo|آخر ثانية
Faixa|Track|全曲|ट्रैक|Pista|المقطع
Lendo…|Reading…|读取中…|पढ़ रहे हैं…|Leyendo…|قراءة…
Até 60 s|Up to 60 s|最多 60 秒|60 s तक|Hasta 60 s|حتى 60 ث
Analisado|Analyzed|已分析|विश्लेषित|Analizado|مدة القياس
Em pausa|Paused|暂停中|रुका हुआ|En pausa|متوقف مؤقتًا
Aguardando áudio|Waiting for audio|等候音频|ऑडियो की प्रतीक्षा|Esperando audio|بانتظار الصوت
Ative o player para ouvir os efeitos|Play the example to hear the effects|播放示例，听听效果|असर सुनने के लिए उदाहरण चलाएँ|Reproduce el ejemplo para oír los efectos|شغّل المثال لسماع المؤثرات
Escuta disponível no player local|Listen with the local player|可用本地播放器试听|स्थानीय प्लेयर पर सुनें|Escucha con el reproductor local|استمع عبر المشغّل المحلي
O som capturado fica fora dos alto-falantes.|Captured audio stays out of the speakers.|采集的声音不会从扬声器播放。|कैप्चर की गई आवाज़ स्पीकर पर नहीं बजती।|El audio capturado no se envía a los altavoces.|لا يخرج الصوت الملتقط من مكبّرات الصوت.
Entrada|Input|输入|इनपुट|Entrada|المدخل
Saída original|Original|原声|मूल|Original|الأصل
Saída|Output|输出|आउटपुट|Salida|المخرج
−78 a 0 dB  ·  Hz|−78 to 0 dB  ·  Hz|−78 至 0 dB  ·  Hz|−78 से 0 dB  ·  Hz|−78 a 0 dB  ·  Hz|−78 إلى 0 dB  ·  Hz
Seco|Dry|干声|सूखा|Seco|جاف
Sala|Room|房间|कमरा|Sala|غرفة
Arena|Arena|场馆|मैदान|Pabellón|صالة
Estádio|Stadium|体育场|स्टेडियम|Estadio|ملعب
Original  ·  efeitos suspensos|Original  ·  effects off|原声  ·  效果已停用|मूल  ·  असर बंद|Original  ·  efectos en pausa|الأصل  ·  المؤثرات متوقفة
Reflexo|Reflection|反射|परावर्तन|Reflejo|انعكاس
Cauda|Tail|尾音|गूँज|Cola|ذيل
Corte|Cutoff|截止|कटऑफ़|Corte|قطع
Seco  ·  sem reflexões adicionadas|Dry  ·  no added reflections|干声  ·  无额外反射|सूखा  ·  अतिरिक्त गूँज नहीं|Seco  ·  sin reflejos añadidos|جاف  ·  بلا انعكاسات مضافة
Compensação|Trim|增益补偿|भरपाई|Compensación|التعويض
Aplicar de novo|Reapply|重新应用|फिर लगाएँ|Volver a aplicar|إعادة التطبيق
Ouvir original|Hear original|听原声|मूल सुनें|Oír original|سماع الأصل
Zerar tudo|Reset all|全部重置|सब रीसेट करें|Restablecer|تصفير الكل
Ativar som|Enable sound|开启声音|आवाज़ चालू करें|Activar audio|تشغيل الصوت
Ganho|Gain|增益|गेन|Ganancia|الكسب
Fonte|Source|来源|स्रोत|Fuente|المصدر
Formato desconhecido|Unknown format|未知格式|अज्ञात फ़ॉर्मैट|Formato desconocido|صيغة غير معروفة
Arquivo  ·  média|File  ·  average|文件  ·  平均|फ़ाइल  ·  औसत|Archivo  ·  media|الملف  ·  المتوسط
Análise|Analysis|分析|विश्लेषण|Análisis|التحليل
Player|Player|播放器|प्लेयर|Reproductor|المشغّل
amostras/s|samples/s|样本/秒|नमूने/s|muestras/s|عينة/ث
Captura  ·  sem retorno de áudio|Capture  ·  no monitoring|采集  ·  不回放|कैप्चर  ·  निगरानी बंद|Captura  ·  sin retorno|التقاط  ·  بلا تشغيل
Reamostrado|Resampled|已重采样|पुनः सैंपल|Remuestreado|أُعيد أخذ العينات
Quantizado|Quantized|已量化|क्वांटित|Cuantizado|مكمّم
Conversão indisponível|Conversion unavailable|无法转换|बदलाव उपलब्ध नहीं|Conversión no disponible|التحويل غير متاح
Preparando áudio…|Preparing audio…|准备音频…|ऑडियो तैयार हो रहा है…|Preparando audio…|تجهيز الصوت…
amostras / canal|samples / channel|样本/声道|नमूने / चैनल|muestras / canal|عينة لكل قناة
PCM equivalente|Equivalent PCM|等效 PCM|समतुल्य PCM|PCM equivalente|مكافئ PCM
Suspenso|Bypassed|已旁通|बायपास|En pausa|متوقف
Reaplicar|Reapply|重新应用|फिर लगाएँ|Reaplicar|إعادة التطبيق
Zerar áudio|Reset audio|重置音频|ऑडियो रीसेट|Reiniciar audio|تصفير الصوت
Estúdio|Studio|工作室|स्टूडियो|Estudio|الاستوديو
Áudio|Audio|音频|ऑडियो|Audio|الصوت
← Voltar|← Back|← 返回|← वापस|← Volver|رجوع →
Isolar banda|Solo band|单听频段|बैंड सुनें|Aislar banda|عزل النطاق
Ouvir tudo|Full mix|恢复全频|सब सुनें|Oír todo|سماع الكل
Medir|Measure|测量|मापें|Medir|قياس
Explorar frequências|Explore frequencies|探索频率|आवृत्तियाँ खोजें|Explorar frecuencias|استكشاف الترددات
Toque nas palavras sublinhadas|Tap underlined words|点按带下划线的词|रेखांकित शब्दों पर टैप करें|Toca las palabras subrayadas|المس الكلمات المسطرة
Os controles agora mostram explicações. Feche a ajuda com × ou Esc para voltar a explorar.|Controls now show definitions. Close help with × or Esc to explore again.|现在点按控件可查看解释。用 × 或 Esc 关闭帮助，继续探索。|अब बटन दबाने पर अर्थ दिखेगा। फिर से आज़माने के लिए × या Esc से मदद बंद करें।|Los controles ahora dan explicaciones. Cierra la ayuda con × o Esc para volver a explorar.|تعرض الأزرار الآن شروحًا. أغلق المساعدة بالضغط على × أو Esc للمتابعة.
Prévia sem som|Silent preview|静音预览|मूक झलक|Vista previa sin sonido|معاينة صامتة
Toque em ▶ Tocar exemplo. Escolha Voz ou Bumbo e use Isolar banda para ouvir a diferença.|Tap ▶ Play example. Pick Voice or Kick, then Solo band to hear the difference.|点按 ▶ 播放示例。选择人声或底鼓，再点「单听频段」听听区别。|▶ उदाहरण सुनें पर टैप करें। आवाज़ या किक ड्रम चुनें, फिर अंतर सुनने के लिए बैंड सुनें दबाएँ।|Toca ▶ Oír ejemplo. Elige Voz o Bombo y pulsa Aislar banda para oír la diferencia.|اضغط ▶ تشغيل المثال. اختر الصوت البشري أو الطبل الكبير ثم عزل النطاق لسماع الفرق.
Compare os canais sem efeitos. Eles voltam quando você sair de Estéreo.|Compare the channels without effects. Your effects return when you leave Stereo.|比较不加效果的声道。退出立体声后会恢复效果。|बिना असर के चैनल की तुलना करें। स्टीरियो छोड़ने पर असर लौट आएँगे।|Compara los canales sin efectos. Los efectos vuelven al salir de Estéreo.|قارن القناتين دون مؤثرات. تعود المؤثرات عند مغادرة وضع الستيريو.
Fechar explicação|Close definition|关闭解释|व्याख्या बंद करें|Cerrar explicación|إغلاق الشرح
Fechar ajuda|Close help|关闭帮助|मदद बंद करें|Cerrar ayuda|إغلاق المساعدة
Ajuda|Help|帮助|मदद|Ayuda|مساعدة
Abrir medida|Open measurement|查看指标|माप खोलें|Abrir medida|عرض القياس
Comparar escalas|Compare scales|比较刻度|पैमाने मिलाएँ|Comparar escalas|مقارنة المقاييس
Desfazer seleção|Clear selection|取消选择|चयन हटाएँ|Quitar selección|إلغاء الاختيار
Explorar|Explore|探索|खोजें|Explorar|استكشف
Ajuda · setas e Enter|Help · arrows and Enter|帮助 · 方向键和回车|मदद · तीर और Enter|Ayuda · flechas y Enter|مساعدة · الأسهم وEnter
Sem retorno|Input only|仅输入|सिर्फ़ इनपुट|Solo entrada|إدخال فقط
Amostras|Samples|采样|नमूने|Muestras|العينات
Som original|Original sound|原声|मूल ध्वनि|Sonido original|الصوت الأصلي
Toque no relevo|Tap the ridges|点按山脊|लहरें छुएँ|Toca el relieve|المس الطيف
Ouça só o que está em cobre|Hear just the copper band|单听铜色区域|सिर्फ़ ताँबे वाला हिस्सा सुनें|Escucha la zona cobriza|استمع إلى الجزء النحاسي
Selecione o relevo para medir. Use o botão para ouvir essa faixa de frequências.|Pick a ridge to measure it. Press the button to hear that band.|点选山脊来测量，按按钮单听这段频率。|मापने के लिए एक लहर चुनें। बटन दबाकर वही आवृत्तियाँ सुनें।|Elige un punto del relieve para medirlo. Pulsa el botón para oír esa banda.|حدّد موضعًا على الطيف لقياسه واضغط الزر لسماع هذا النطاق.
Agora escolha um som|Now pick a sound|现在，选一种声音|अब एक आवाज़ चुनें|Elige un sonido|اختر صوتًا الآن
Toque em Voz ou Bumbo. O que mais aparece na mesma faixa?|Try Voice or Kick. What else shares that band?|点人声或底鼓。还有什么声音也在这段频率里？|आवाज़ या किक ड्रम चुनें। उसी बैंड में और क्या सुनाई देता है?|Prueba Voz o Bombo. ¿Qué más suena en esa banda?|جرّب الصوت البشري أو الطبل. ماذا تسمع أيضًا في النطاق نفسه؟
Onde está esse som?|Where is that sound?|这个声音在哪里？|यह ध्वनि कहाँ है?|¿Dónde está ese sonido?|أين هذا الصوت؟
Cada crista é um instante. Escolha um ponto e compare o nível com as barras vizinhas.|Each ridge is a moment. Pick a point and compare the level with nearby bars.|每道山脊代表一个时刻。选一点，和旁边的柱子比较电平。|हर लहर एक पल है। एक जगह चुनकर पास की पट्टियों से स्तर मिलाएँ।|Cada cresta es un instante. Elige un punto y compara su nivel con las barras vecinas.|كل خط لحظة. اختر نقطة وقارن مستواها بالأعمدة المجاورة.
O que sobrou no filtro?|What made it through?|滤波后还剩什么？|फ़िल्टर से क्या बचा?|¿Qué deja pasar el filtro?|ماذا يمر عبر المرشح؟
As bordas do filtro são graduais. O gráfico continua medindo a entrada.|The filter fades at the edges. The chart still measures the input.|滤波边缘逐渐衰减。图表仍测量输入。|फ़िल्टर के किनारों पर आवाज़ धीरे घटती है। ग्राफ़ इनपुट मापता रहता है।|El filtro atenúa gradualmente los bordes. El gráfico sigue midiendo la entrada.|يخفّ الصوت تدريجيًا عند حدود المرشح. يظل الرسم يقيس المدخل.
Qual som ocupa essa faixa?|What can you hear in this band?|这段频率里有什么？|इस बैंड में क्या है?|¿Qué suena en esta banda?|ماذا تسمع في هذا النطاق؟
Toque no relevo e compare as barras. Use Isolar banda para ouvir a região em cobre.|Tap a ridge and compare the bars. Choose Solo band to hear the copper region.|点按山脊，比较各频段的柱高。点「单听频段」试听铜色区域。|लहर पर टैप करके पट्टियों की तुलना करें। ताँबे के रंग वाला हिस्सा सुनने के लिए “बैंड सुनें” चुनें।|Toca el relieve y compara las barras. Pulsa Aislar banda para oír la zona cobriza.|المس أحد المنحنيات وقارن الأعمدة. اختر «عزل النطاق» لسماع الجزء النحاسي.
Tocar|Play|播放|चलाएँ|Oír|تشغيل
Só análise|Analysis only|仅分析|केवल विश्लेषण|Solo análisis|تحليل فقط
Ative o som|Enable sound|开启声音|आवाज़ चालू करें|Activa el sonido|شغّل الصوت
Ouvindo|Listening|正在听|सुन रहे हैं|Escuchando|تستمع إلى
esquerda|left|左|बायाँ|izquierda|اليسار
direita|right|右|दायाँ|derecha|اليمين
diferença|difference|差分|अंतर|diferencia|الفرق
mono|mono|单声道|मोनो|mono|أحادي
Preparando…|Preparing…|准备中…|तैयार हो रहा है…|Preparando…|تجهيز…
Média|Avg|平均|औसत|Prom.|متوسط
Um só canal|One channel|只有一个声道|एक ही चैनल|Un solo canal|قناة واحدة
É preciso um par estéreo para comparar esquerda e direita.|You need two stereo channels to compare left and right.|比较左右声道需要一对立体声信号。|बाएँ और दाएँ की तुलना के लिए दो स्टीरियो चैनल चाहिए।|Para comparar izquierda y derecha hacen falta dos canales estéreo.|تحتاج إلى قناتين ستيريو لمقارنة اليسار واليمين.
Sinal muito fraco|Very weak signal|信号很弱|बहुत कमज़ोर सिग्नल|Señal muy débil|الإشارة ضعيفة جدًا
O silêncio não revela como os canais se relacionam.|Silence tells us little about how the channels relate.|静音时无法看出两边的信号有什么关系。|ख़ामोशी में चैनलों का आपसी संबंध पता नहीं चलता।|El silencio no revela cómo se relacionan los canales.|في الصمت لا يمكن معرفة العلاقة بين القناتين.
Som só à esquerda|Left channel only|只有左声道有声音|आवाज़ सिर्फ़ बाएँ|Sonido solo a la izquierda|الصوت في اليسار فقط
Ao tirar a média com o canal mudo, a amplitude cai pela metade.|Averaging with the silent channel halves the amplitude.|与静音声道取平均后，振幅减半。|मौन चैनल के साथ औसत लेने पर आयाम आधा हो जाता है।|Al promediar con el canal en silencio, la amplitud se reduce a la mitad.|عند أخذ المتوسط مع القناة الصامتة، ينخفض الاتساع إلى النصف.
Som só à direita|Right channel only|只有右声道有声音|आवाज़ सिर्फ़ दाएँ|Sonido solo a la derecha|الصوت في اليمين فقط
Quase tudo se cancela|Almost total cancellation|声音几乎全被抵消|लगभग पूरी आवाज़ मिट जाती है|Casi todo se cancela|يكاد الصوت يتلاشى
Os sinais têm sentidos opostos. Em mono, sobra muito pouco som.|The signals pull in opposite directions. Very little sound remains in mono.|两路信号方向相反，合成单声道后几乎听不到声音。|दोनों सिग्नल विपरीत दिशाओं में हैं। मोनो में बहुत कम आवाज़ बचती है।|Las señales van en sentidos opuestos. En mono apenas queda sonido.|تتعاكس الإشارتان، فلا يبقى سوى قليل من الصوت في المونو.
Os canais se anulam em parte|Partial cancellation|两路信号部分抵消|सिग्नल कुछ हद तक एक-दूसरे को मिटाते हैं|Los canales se cancelan en parte|تتلاشى الإشارتان جزئيًا
A soma em mono perde mais da metade da potência. Algum detalhe pode sumir.|The mono mix loses over half its power. Some details may disappear.|合成单声道后，功率损失过半，某些细节可能消失。|मोनो मिक्स में आधी से ज़्यादा शक्ति घट जाती है। कुछ बारीकियाँ गायब हो सकती हैं।|La mezcla en mono pierde más de la mitad de la potencia. Algún detalle puede desaparecer.|يفقد مزيج المونو أكثر من نصف القدرة، وقد تختفي بعض التفاصيل.
Canais quase idênticos|Nearly identical channels|两路信号几乎相同|लगभग एक जैसे चैनल|Canales casi idénticos|القناتان متطابقتان تقريبًا
O traço central quase some. A média preserva praticamente todo o som.|The center trace nearly vanishes. The average keeps almost all the sound.|中间的波形近乎消失。取平均后几乎保留了全部声音。|बीच की रेखा लगभग गायब है। औसत में लगभग पूरी आवाज़ बचती है।|La curva central casi desaparece. El promedio conserva casi todo el sonido.|يكاد الخط الأوسط يختفي، ويحافظ المتوسط على معظم الصوت.
Correlação indefinida|Undefined correlation|相关系数未定义|सहसंबंध अपरिभाषित|Correlación indefinida|الارتباط غير محدد
A comparação exige sinal nos dois canais.|Both channels need a signal to compare them.|两路都有信号才能比较。|तुलना के लिए दोनों चैनलों में सिग्नल चाहिए।|Para comparar hace falta señal en ambos canales.|تتطلب المقارنة وجود إشارة في كلتا القناتين.
A correlação caiu abaixo de zero|Correlation fell below zero|相关系数降到零以下|सहसंबंध शून्य से नीचे गया|La correlación cayó por debajo de cero|انخفض الارتباط دون الصفر
Nesse instante, a soma enfraquece o sinal. Ouça se algum detalhe se perde em mono.|Here, summing weakens the signal. Listen for details that disappear in mono.|此时叠加会削弱信号。听听单声道里有没有丢失细节。|इस पल जोड़ने पर सिग्नल कमज़ोर होता है। सुनें कि मोनो में कोई बारीकी खोती है या नहीं।|En este punto, sumar debilita la señal. Escucha si se pierde algún detalle en mono.|يُضعف الجمع الإشارة هنا. أصغِ لترى إن كانت بعض التفاصيل تضيع في المونو.
As formas se acompanham|The waves move together|两路波形走势相近|दोनों तरंगें साथ चलती हैं|Las ondas van a la par|تتحرك الموجتان معًا
Ondas parecidas podem ter volumes diferentes nos dois lados.|Similar waves can have different levels on either side.|波形相似，左右音量也可能不同。|तरंगें मिलती-जुलती हों, फिर भी दोनों तरफ़ का स्तर अलग हो सकता है।|Dos ondas parecidas pueden tener niveles distintos a cada lado.|قد تتشابه الموجتان ويختلف مستوى الصوت بين الجانبين.
Pouca coincidência|Little correlation|波形关联较弱|कम सहसंबंध|Poca correlación|ارتباط ضعيف
As ondas variam de formas diferentes. Confira o que resta em mono.|The waves change differently. Check what remains in mono.|两路波形的变化不同。听听合成单声道后还剩什么。|तरंगें अलग-अलग ढंग से बदलती हैं। सुनें कि मोनो में क्या बचता है।|Las ondas varían de forma distinta. Escucha qué queda en mono.|تتغير الموجتان بطرق مختلفة. استمع إلى ما يبقى في المونو.
Movimento em comum|Moving together|波形同向变化|एक जैसी चाल|Movimiento en común|حركة مشتركة
Quanto mais as ondas coincidem, mais elas se reforçam na soma.|The more closely the waves align, the more they reinforce each other when summed.|波形越一致，叠加时就越能相互增强。|तरंगें जितनी मेल खाती हैं, जोड़ने पर एक-दूसरे को उतना मज़बूत करती हैं।|Cuanto más coinciden las ondas, más se refuerzan al sumarlas.|كلما زاد توافق الموجتين، زاد تعزيزهما لبعضهما عند الجمع.
Quase tudo passa para mono|Almost all the sound survives mono|单声道保留了几乎全部声音|मोनो में लगभग पूरी आवाज़ बचती है|Casi todo el sonido pasa a mono|يبقى معظم الصوت في المونو
Mesmo com pouca perda de potência, a posição lateral desaparece.|Even with little power loss, the sound loses its left-to-right position.|即使功率损失很小，声音的左右位置也会消失。|शक्ति कम ही घटे, तब भी आवाज़ का बायाँ-दायाँ स्थान मिट जाता है।|Aunque apenas se pierda potencia, la posición lateral desaparece.|يختفي موقع الصوت بين اليسار واليمين حتى مع فقدان قليل من القدرة.
O que fica em mono|What remains in mono|单声道里还剩什么|मोनो में क्या बचता है|Qué queda en mono|ما يبقى في المونو
A média reúne os dois canais. Ondas com sinais opostos podem se cancelar.|The average combines both channels. Waves with opposite polarity can cancel.|取平均会合并两路信号。极性相反的波形可能相互抵消。|औसत दोनों चैनलों को मिलाता है। विपरीत ध्रुवता की तरंगें एक-दूसरे को मिटा सकती हैं।|El promedio reúne ambos canales. Las ondas de polaridad opuesta pueden anularse.|يجمع المتوسط القناتين. وقد تلغي الموجات المتعاكسة القطبية بعضها.
A potência troca de lado|Power shifts between sides|功率在左右声道间转移|शक्ति एक तरफ़ से दूसरी तरफ़ जाती है|La potencia cambia de lado|تنتقل القدرة بين الجانبين
A diferença pode ficar igual quando um som sai de um lado e vai para o outro.|The difference can stay the same as a sound moves from one side to the other.|声音从一侧移到另一侧时，差值的强度可能不变。|आवाज़ एक तरफ़ से दूसरी तरफ़ जाए, तो अंतर की ताक़त वही रह सकती है।|La intensidad de la diferencia puede mantenerse al pasar un sonido de un lado al otro.|قد تبقى قوة الفرق ثابتة حين ينتقل الصوت من جانب إلى آخر.
O destaque troca de lado|The emphasis shifts sides|更突出的声道在变化|उभरता पक्ष बदलता है|El énfasis cambia de lado|يتبدل الجانب الأبرز
Ora a esquerda tem mais potência, ora a direita. Isso pode soar como movimento.|Power shifts from left to right and back. It can sound like movement.|左右声道轮流占优，听起来像声音在移动。|कभी बाएँ की शक्ति ज़्यादा होती है, कभी दाएँ की। आवाज़ चलती हुई लग सकती है।|A veces hay más potencia a la izquierda y a veces a la derecha. Puede sonar a movimiento.|تغلب القدرة تارةً في اليسار وتارةً في اليمين. وقد يبدو الصوت وكأنه يتحرك.
O que muda ao ouvir em mono|What changes in mono|听单声道时有什么变化|मोनो में क्या बदलता है|Qué cambia al escuchar en mono|ما الذي يتغير في المونو
Nos picos em cobre, uma fração maior da potência se perde em mono.|At the copper peaks, mono loses a larger share of the power.|铜色峰值越高，合成单声道时损失的功率比例越大。|ताँबे के रंग वाले शिखरों पर मोनो में शक्ति का बड़ा हिस्सा घटता है।|En los picos cobrizos, se pierde una mayor proporción de potencia en mono.|عند القمم النحاسية، يفقد المونو نسبة أكبر من القدرة.
A diferença entre canais varia|The channel difference varies|声道之间的差异在变化|चैनलों का अंतर बदलता है|La diferencia entre canales varía|يتغير الفرق بين القناتين
Reflexos de uma sala ou sons em posições distintas podem criar essa variação.|Room reflections or sounds in different positions can cause this variation.|房间里的声反射或不同位置的声音都可能造成这种变化。|कमरे से लौटती ध्वनि या अलग-अलग जगहों की आवाज़ें यह बदलाव ला सकती हैं।|Los reflejos de una sala o los sonidos en distintas posiciones pueden causar esta variación.|قد ينشأ هذا التغير عن انعكاسات الغرفة أو عن أصوات من أماكن مختلفة.
Os canais estão próximos|The channels are similar|两路声道的信号相近|चैनल काफ़ी मिलते-जुलते हैं|Los canales se parecen|القناتان متقاربتان
A diferença tem pouca energia. Quase toda a potência passa para mono.|The difference has little energy. Almost all the power survives in mono.|差分信号的能量很低，单声道保留了几乎全部功率。|अंतर में कम ऊर्जा है। मोनो में लगभग पूरी शक्ति बचती है।|La diferencia tiene poca energía. Casi toda la potencia se conserva en mono.|طاقة الفرق ضعيفة. يحتفظ المونو بمعظم القدرة.
Mais energia à esquerda|More energy on the left|左侧能量更高|बाएँ ज़्यादा ऊर्जा|Más energía a la izquierda|طاقة أكبر في اليسار
Mais energia à direita|More energy on the right|右侧能量更高|दाएँ ज़्यादा ऊर्जा|Más energía a la derecha|طاقة أكبر في اليمين
Só a diferença de volume já pode deslocar o som para um lado.|A level difference alone can pull the sound to one side.|仅左右音量的差异，就能让声音听起来偏向一侧。|सिर्फ़ स्तर का अंतर भी आवाज़ को एक तरफ़ खिसका सकता है।|Solo con una diferencia de nivel, el sonido puede desplazarse hacia un lado.|يكفي اختلاف مستوى الصوت ليبدو الصوت أقرب إلى أحد الجانبين.
O que separa os canais|What sets the channels apart|哪些声音让左右不同|चैनलों में अंतर किससे आता है|Qué distingue a los canales|ما يميز القناتين
Em mono, a parte em cobre se perde. Isso pode mudar o equilíbrio de vozes e reverberação.|Mono drops the copper part. That can change the balance of voices and reverb.|合成单声道时，铜色部分会消失，可能改变人声与混响的平衡。|मोनो में ताँबे के रंग वाला हिस्सा खो जाता है। इससे आवाज़ों और गूँज का संतुलन बदल सकता है।|En mono se pierde la parte cobriza. Puede cambiar el equilibrio entre las voces y la reverberación.|يختفي الجزء النحاسي في المونو، وقد يتغير بذلك توازن الأصوات والصدى.
Vozes em lados diferentes ou reflexos de uma sala podem aparecer em cobre.|Voices on different sides or room reflections can show up in copper.|来自不同侧的人声或房间里的声反射，都可能显示为铜色。|अलग-अलग तरफ़ की आवाज़ें या कमरे से लौटती ध्वनि ताँबे के रंग में दिख सकती है।|Las voces en distintos lados o los reflejos de una sala pueden aparecer en color cobre.|قد تظهر الأصوات من جوانب مختلفة أو انعكاسات الغرفة باللون النحاسي.
Silêncio neste trecho|Silence in this section|这一段接近静音|इस हिस्से में ख़ामोशी|Silencio en este tramo|صمت في هذا المقطع
Sem sinal suficiente para interpretar a medida.|The signal is too weak to interpret this reading.|信号太弱，无法解读这个读数。|इस माप को समझने के लिए सिग्नल बहुत कम है।|La señal es demasiado débil para interpretar la medida.|الإشارة أضعف من أن تُفسَّر هذه القراءة.
Mais energia que a média|More energy than average|能量高于平均水平|औसत से ज़्यादा ऊर्जा|Más energía que la media|طاقة أعلى من المتوسط
Menos energia que a média|Less energy than average|能量低于平均水平|औसत से कम ऊर्जा|Menos energía que la media|طاقة أقل من المتوسط
O corpo do som|The body of the sound|声音的整体强度|आवाज़ का भराव|El cuerpo del sonido|جسم الصوت
O RMS acompanha a energia média. Um pico breve pode passar quase despercebido aqui.|RMS tracks average energy. A brief peak may barely register here.|RMS 反映平均能量，短暂的峰值可能几乎看不出来。|RMS औसत ऊर्जा दर्शाता है। एक छोटा शिखर यहाँ मुश्किल से दिख सकता है।|El RMS sigue la energía media. Un pico breve puede pasar casi inadvertido aquí.|يتتبّع RMS متوسط الطاقة. وقد تكاد القمة العابرة تمر من دون أثر.
Perto do teto digital|Near the digital ceiling|接近数字上限|डिजिटल सीमा के पास|Cerca del límite digital|قرب الحد الرقمي
Há pouca margem para aumentar o ganho sem ultrapassar o limite.|There is little room to raise the gain before clipping.|可用余量很小，再提高增益就容易削波。|गेन बढ़ाने की गुंजाइश कम है। इससे आगे सिग्नल कट सकता है।|Queda poco margen para subir la ganancia antes de recortar la señal.|لا يوجد مجال كبير لرفع الكسب قبل قصّ الإشارة.
O instante mais forte|The strongest instant|最强的瞬间|सिग्नल का सबसे ऊँचा पल|El instante más fuerte|أقوى لحظة
O pico mostra a margem até o teto digital. Um único estalo pode defini-lo.|The peak shows the headroom to the digital ceiling. A single click can set it.|峰值显示离数字上限还有多少余量，一声短促的咔嗒就能决定它。|शिखर बताता है कि डिजिटल सीमा तक कितनी जगह है। एक चटक भी इसे तय कर सकती है।|El pico indica cuánto margen queda hasta el límite digital. Un solo chasquido puede determinarlo.|تبيّن القمة الهامش حتى الحد الرقمي. وقد تكفي طقّة واحدة لتحديدها.
Quanto o pico se destaca|How far the peak stands out|峰值有多突出|शिखर कितना उभरता है|Cuánto destaca el pico|مدى بروز القمة
Quanto maior a distância até o RMS, mais o pico sobressai ao nível médio.|The wider the gap to RMS, the higher the peak stands above the average level.|峰值与 RMS 的差距越大，它就越高于平均电平。|RMS से फ़ासला जितना बड़ा, शिखर औसत स्तर से उतना ऊपर होता है।|Cuanto mayor sea la distancia al RMS, más sobresale el pico sobre el nivel medio.|كلما زاد الفرق عن RMS، برزت القمة أكثر فوق المستوى المتوسط.
Fora da faixa medida|Outside the measured range|超出测量频段|मापी गई सीमा से बाहर|Fuera del rango medido|خارج النطاق المقاس
Não há energia suficiente entre 32 e 16.384 Hz.|There is too little energy between 32 and 16,384 Hz.|32 至 16,384 Hz 的能量不足。|32 से 16,384 Hz के बीच पर्याप्त ऊर्जा नहीं है।|No hay suficiente energía entre 32 y 16 384 Hz.|لا توجد طاقة كافية بين 32 و16,384 هرتز.
O centro de gravidade do som|The sound’s center of gravity|声音的频谱重心|आवाज़ का गुरुत्व-केंद्र|El centro de gravedad del sonido|مركز ثقل الصوت
Mais agudos ou menos graves puxam o centro para cima. O som pode parecer mais brilhante.|More highs or less bass lift the center. The sound may seem brighter.|高频增强或低频减弱，都会抬高重心，声音可能听起来更明亮。|ज़्यादा ऊँची या कम नीची आवृत्तियाँ केंद्र को ऊपर खींचती हैं। आवाज़ ज़्यादा चमकीली लग सकती है।|Más agudos o menos graves elevan el centro. El sonido puede parecer más brillante.|ترفع زيادة الترددات الحادة أو تراجع الغليظة مركز الثقل. وقد يبدو الصوت أكثر سطوعًا.
Onde se acumulam 85%|Where 85% adds up|累计功率达到 85% 的位置|85% शक्ति कहाँ तक जमा होती है|Dónde se acumula el 85 %|أين تتراكم 85٪ من القدرة
A curva soma a potência dos graves aos agudos. Acima da marca ainda pode haver brilho.|The curve adds up power from low to high. Frequencies above the mark can still add brightness.|曲线从低频到高频累加功率。标记以上的频率仍可能带来明亮感。|वक्र निचली से ऊँची आवृत्तियों तक शक्ति जोड़ता है। निशान के ऊपर भी चमक हो सकती है।|La curva acumula potencia de graves a agudos. Por encima de la marca aún puede haber brillo.|يجمع المنحنى القدرة من الترددات الغليظة إلى الحادة. وقد يبقى شيء من السطوع فوق العلامة.
Os graves dominam|Lows dominate|低频占主导|निचली आवृत्तियाँ हावी हैं|Dominan los graves|تغلب الترددات الغليظة
Os médios dominam|Mids dominate|中频占主导|मध्य आवृत्तियाँ हावी हैं|Dominan los medios|تغلب الترددات المتوسطة
Os agudos dominam|Highs dominate|高频占主导|ऊँची आवृत्तियाँ हावी हैं|Dominan los agudos|تغلب الترددات الحادة
O peso da base|The weight of the low end|低频的厚重感|नीची आवृत्तियों का वज़न|El peso de los graves|ثقل الترددات الغليظة
O corpo das notas|The body of the notes|音符的饱满感|स्वरों का भराव|El cuerpo de las notas|جسم النغمات
O brilho dos ataques|The brightness of attacks|起音的明亮感|आघातों की चमक|El brillo de los ataques|سطوع بدايات الأصوات
Bumbo e baixo podem ocupar a mesma região e encobrir um ao outro.|Kick and bass can overlap in this range and mask each other.|底鼓和贝斯可能落在同一频段，互相掩盖。|किक ड्रम और बेस इसी दायरे में आकर एक-दूसरे को दबा सकते हैं।|El bombo y el bajo pueden coincidir en esta zona y enmascararse.|قد يتداخل صوت الطبل الغليظ والباص في هذا النطاق ويحجب أحدهما الآخر.
Voz e instrumentos dividem essa região. Um pode dificultar a escuta do outro.|Voices and instruments share this range and can mask each other.|人声与乐器共用这个频段，可能互相掩盖。|गायन और वाद्य इसी दायरे में एक-दूसरे को दबा सकते हैं।|La voz y los instrumentos comparten esta zona. Uno puede enmascarar al otro.|يتشارك الصوت البشري والآلات هذا النطاق، وقد يحجب أحدهما الآخر.
Pratos e consoantes podem se destacar aqui, mesmo com pouca potência.|Cymbals and consonants can stand out here, even at low power.|即使功率不高，镲片声和辅音也可能在这里格外突出。|कम शक्ति पर भी झाँझ और व्यंजन यहाँ उभर सकते हैं।|Los platos y las consonantes pueden destacar aquí, incluso con poca potencia.|قد تبرز الصنوج والحروف الساكنة هنا حتى مع قدرة منخفضة.
Sem ataques detectados|No attacks detected|未检测到起音|कोई आघात नहीं मिला|Sin ataques detectados|لم تُرصد بدايات صوتية
Um som sustentado pode ter muita energia sem novas entradas.|A sustained sound can have plenty of energy without any fresh attacks.|持续音即使没有新的起音，也可能有很高的能量。|टिकी हुई आवाज़ में नए आघातों के बिना भी काफ़ी ऊर्जा हो सकती है।|Un sonido sostenido puede tener mucha energía sin nuevos ataques.|قد يحمل الصوت المستمر طاقة كبيرة من دون بدايات جديدة.
Quantas entradas cabem em um segundo|How many attacks fit in a second|一秒内有几次起音|एक सेकंड में कितने आघात|Cuántos ataques hay en un segundo|كم بداية صوتية تتسع لها ثانية؟
Uma virada de bateria pode criar mais ataques sem acelerar a música.|A drum fill can add attacks without speeding up the music.|一段鼓花可以增加起音次数，音乐速度却可以不变。|ड्रम फ़िल संगीत की गति बढ़ाए बिना आघात बढ़ा सकता है।|Una variación de batería puede añadir ataques sin acelerar la música.|قد تضيف حركة انتقالية على الطبول بدايات صوتية من دون أن تسرّع الموسيقى.
Ainda sem intervalo|No interval yet|还没有间隔|अभी कोई अंतराल नहीं|Aún sin intervalo|لا فاصل زمني بعد
Dois ataques formam o primeiro intervalo.|The first two attacks make the first interval.|前两次起音之间才形成第一个间隔。|पहले दो आघातों के बीच पहला अंतराल बनता है।|Los dos primeros ataques forman el primer intervalo.|يتشكل الفاصل الأول بين أول بدايتين صوتيتين.
O espaço entre ataques|The space between attacks|起音之间的间隔|आघातों के बीच का अंतराल|El espacio entre ataques|الفاصل بين بدايات الأصوات
A mediana mostra a distância típica. Várias notas podem caber em uma batida.|The median shows the typical gap. Several notes can fit in one beat.|中位数反映典型的间隔。一拍里可以有多个音符。|माध्यिका सामान्य अंतराल दिखाती है। एक बीट में कई स्वर आ सकते हैं।|La mediana muestra el intervalo típico. En un pulso caben varias notas.|يوضح الوسيط الفاصل المعتاد، وقد تتسع النبضة لعدة نغمات.
Por que a escala é logarítmica?|Why use a logarithmic scale?|为什么用对数刻度？|लॉग स्केल क्यों?|¿Por qué una escala logarítmica?|لماذا نستخدم مقياسًا لوغاريتميًا؟
De 110 a 220 Hz e de 220 a 440 Hz, o Lá sobe uma oitava. A régua dá o mesmo espaço a cada dobra da frequência.|From 110 to 220 Hz and from 220 to 440 Hz, A rises an octave. Each doubling takes up the same space.|从 110 到 220 Hz，再到 440 Hz，A 音每次升高一个八度。频率每翻一倍，就占同样的宽度。|110 से 220 Hz और 220 से 440 Hz तक A एक ऑक्टेव चढ़ता है। आवृत्ति दोगुनी होने पर स्केल पर उतनी ही जगह लगती है।|De 110 a 220 Hz y de 220 a 440 Hz, el La sube una octava. Cada duplicación ocupa el mismo espacio.|ترتفع نغمة لا أوكتافًا من 110 إلى 220 هرتز، ثم أوكتافًا آخر إلى 440. ويشغل كل تضاعف للتردد المساحة نفسها.
Por que os graves se apertam?|Why do the lows bunch up?|为什么低频挤在一起？|नीची आवृत्तियाँ क्यों सिमटती हैं?|¿Por qué se comprimen los graves?|لماذا تضيق مساحة الترددات الغليظة؟
Na escala linear, somar 220 Hz ocupa o dobro do espaço de somar 110 Hz. Nos dois saltos, o Lá sobe uma oitava.|On a linear scale, adding 220 Hz takes twice the space of adding 110 Hz. Both jumps raise A by one octave.|在线性刻度上，增加 220 Hz 占用的宽度是增加 110 Hz 的两倍，但两次都是 A 音升高一个八度。|रैखिक स्केल पर 220 Hz जोड़ने में 110 Hz से दोगुनी जगह लगती है। दोनों छलाँगों में A एक ऑक्टेव चढ़ता है।|En la escala lineal, sumar 220 Hz ocupa el doble que sumar 110 Hz. En ambos saltos, el La sube una octava.|على المقياس الخطي، تشغل زيادة 220 هرتز ضعف مساحة زيادة 110 هرتز. وفي كلتا القفزتين ترتفع نغمة لا أوكتافًا.
Uma lupa nos graves|Zooming in on the lows|放大低频|नीची आवृत्तियों को पास से देखें|Los graves con lupa|تكبير الترددات الغليظة
Aqui cabem quatro oitavas, de 32 a 512 Hz. Os graves ganham espaço. O som acima de 512 Hz continua tocando fora do gráfico.|Four octaves fit here, from 32 to 512 Hz. The lows get more space. You still hear frequencies above 512 Hz, beyond the graph.|这里展开 32 至 512 Hz 的四个八度，低频有了更多空间。图外 512 Hz 以上的声音仍然听得到。|यहाँ 32 से 512 Hz तक चार ऑक्टेव हैं, इसलिए नीची आवृत्तियों को ज़्यादा जगह मिलती है। 512 Hz से ऊपर की आवाज़ ग्राफ़ के बाहर भी सुनाई देती है।|Aquí caben cuatro octavas, de 32 a 512 Hz. Los graves ganan espacio. Por encima de 512 Hz, el sonido se sigue oyendo fuera del gráfico.|يتسع الرسم هنا لأربعة أوكتافات من 32 إلى 512 هرتز، فتكبر مساحة الترددات الغليظة. وتظل الترددات الأعلى مسموعة خارج الرسم.
As leituras voltam quando houver sinal.|Readings return when the signal comes back.|信号恢复后，读数就会回来。|सिग्नल लौटते ही माप फिर दिखेंगे।|Las lecturas vuelven cuando regresa la señal.|تعود القراءات عند عودة الإشارة.
O peso do bumbo|The kick’s weight|底鼓的重量感|किक ड्रम का वज़न|El peso del bombo|ثقل الطبل الغليظ
O baixo também pode acender essa região. Observe se a energia pulsa ou se sustenta.|Bass can light up this range too. Watch whether the energy pulses or holds.|贝斯也能点亮这个频段。看看能量是一下下跳动，还是持续不变。|बेस भी इस हिस्से को चमका सकता है। देखें कि ऊर्जा धड़कती है या टिकी रहती है।|El bajo también puede iluminar esta zona. Fíjate si la energía pulsa o se mantiene.|قد يضيء الباص هذا النطاق أيضًا. راقب ما إذا كانت الطاقة تنبض أم تستمر.
O corpo da caixa|The body of the snare|军鼓的饱满感|स्नेयर ड्रम का भराव|El cuerpo de la caja|جسم صوت طبل السنير
Um golpe pode deixar um pulso curto aqui e uma cauda de ruído nos agudos.|A hit can leave a short pulse here and a trail of noise in the highs.|一次击打可能在这里留下短促的脉冲，并在高频留下噪声尾音。|एक चोट यहाँ छोटी धड़कन और ऊँची आवृत्तियों में शोर की लकीर छोड़ सकती है।|Un golpe puede dejar un pulso breve aquí y una cola de ruido en los agudos.|قد تترك الضربة نبضة قصيرة هنا وذيلًا من الضجيج في الترددات الحادة.
Presença da voz|Vocal presence|人声的清晰感|गायन की मौजूदगी|Presencia de la voz|حضور الصوت البشري
Essa região ajuda a distinguir as palavras. Guitarras também podem ocupá-la.|This range helps words come through. Guitars can share it too.|这个频段有助于听清字词，吉他声也可能出现在这里。|इस दायरे में शब्द साफ़ सुनाई देते हैं। गिटार भी यहाँ आ सकते हैं।|Esta zona ayuda a distinguir las palabras. Las guitarras también pueden ocuparla.|يساعد هذا النطاق على تمييز الكلمات، وقد تشغله الغيتارات أيضًا.
Brilho e textura|Brightness and texture|明亮感与质感|चमक और बनावट|Brillo y textura|السطوع والملمس
Pratos e sons de “s” podem deixar rastros curtos nessa região.|Cymbals and “s” sounds can leave short trails in this range.|镲片声和「s」音可能在这个频段留下短暂的痕迹。|झाँझ और “स” की ध्वनियाँ इस दायरे में छोटी लकीरें छोड़ सकती हैं।|Los platos y el sonido de la «s» pueden dejar rastros breves en esta zona.|قد تترك الصنوج وأصوات السين آثارًا قصيرة في هذا النطاق.
Só o lado esquerdo toca. O direito fica em silêncio.|Only the left side plays. The right stays silent.|只播放左侧，右侧静音。|सिर्फ़ बायाँ हिस्सा बजता है। दायाँ शांत रहता है।|Solo suena el lado izquierdo. El derecho queda en silencio.|يصدر الصوت من اليسار فقط، ويبقى اليمين صامتًا.
Só o lado direito toca. O esquerdo fica em silêncio.|Only the right side plays. The left stays silent.|只播放右侧，左侧静音。|सिर्फ़ दायाँ हिस्सा बजता है। बायाँ शांत रहता है।|Solo suena el lado derecho. El izquierdo queda en silencio.|يصدر الصوت من اليمين فقط، ويبقى اليسار صامتًا.
Você ouve metade da diferença nos dois lados. O que é igual nos dois canais desaparece.|You hear half the difference on both sides. Anything identical in both channels disappears.|两侧都播放一半的差分信号。两路声道里相同的部分会消失。|दोनों तरफ़ आधा अंतर सुनाई देता है। दोनों चैनलों में जो एक जैसा है, वह मिट जाता है।|Oyes la mitad de la diferencia en ambos lados. Lo que los canales tienen en común desaparece.|تسمع نصف الفرق في الجانبين. ويختفي ما تتطابق فيه القناتان.
Σ mostra a soma dos canais dividida por dois. Ondas opostas podem se cancelar.|Σ shows the sum of the channels divided by two. Opposite waves can cancel.|Σ 显示两路声道相加后除以二的结果。方向相反的波形可能抵消。|Σ दोनों चैनलों का योग दो से भाग देकर दिखाता है। विपरीत तरंगें एक-दूसरे को मिटा सकती हैं।|Σ muestra la suma de los canales dividida entre dos. Las ondas opuestas pueden cancelarse.|يعرض Σ مجموع القناتين مقسومًا على اثنين. وقد تلغي الموجات المتعاكسة بعضها.
Estéreo tem dois canais|Stereo has two channels|立体声有两个声道|स्टीरियो में दो चैनल हैं|El estéreo tiene dos canales|للستيريو قناتان
Pulso da música|Musical pulse|音乐的脉搏|संगीत की ताल|Pulso musical|نبض الموسيقى
Cada batida pode conter vários ataques. Os riscos em cobre mostram onde eles caem.|Each beat can contain several attacks. The copper marks show where they land.|一拍里可以有多次起音。铜色短线标出它们出现的位置。|एक बीट में कई आघात हो सकते हैं। ताँबे के रंग के निशान उनकी जगह दिखाते हैं।|Cada pulso puede contener varios ataques. Las marcas cobrizas señalan dónde caen.|قد تتضمن كل نبضة عدة بدايات صوتية. وتبيّن العلامات النحاسية مواضعها.
À procura do pulso|Looking for the beat|寻找节拍|बीट की तलाश|Buscando el pulso|البحث عن النبض
O andamento depende de uma repetição estável. Um ataque isolado não basta.|Tempo needs a steady pattern. One attack is not enough.|速度需要稳定的重复规律才能确定，仅一次起音还不够。|टेम्पो के लिए नियमित दोहराव चाहिए। एक अकेला आघात काफ़ी नहीं है।|El tempo depende de una repetición estable. Un ataque aislado no basta.|تعتمد سرعة الإيقاع على تكرار منتظم. ولا تكفي بداية صوتية واحدة.
A onda mostra o sinal da música neste instante.|The waveform shows the music signal at this instant.|波形显示音乐此刻的信号。|तरंग इस क्षण संगीत का सिग्नल दिखाती है।|La onda muestra la señal de la música en este instante.|يعرض شكل الموجة إشارة الموسيقى في هذه اللحظة.
A FFT mede a energia de cada frequência da música.|The FFT measures the energy of each frequency in the music.|FFT 测量音乐中每个频率的能量。|FFT संगीत की हर आवृत्ति की ऊर्जा मापता है।|La FFT mide la energía de cada frecuencia de la música.|يقيس تحويل فورييه السريع طاقة كل تردد في الموسيقى.
O relevo guarda os últimos cinco segundos do espectro.|The relief stores the last five seconds of the spectrum.|地形图保存频谱最近五秒的数据。|यह उभरा हुआ दृश्य स्पेक्ट्रम के पिछले पाँच सेकंड सहेजता है।|El relieve conserva los últimos cinco segundos del espectro.|يحفظ التضاريس آخر خمس ثوانٍ من الطيف.
Energia por faixa|Energy by band|各频段能量|बैंड के अनुसार ऊर्जा|Energía por banda|الطاقة حسب النطاق
Faixa dominante|Dominant band|主导频段|प्रमुख बैंड|Banda dominante|النطاق السائد
Amostras e bits|Samples and bits|采样与位深|सैंपल और बिट|Muestras y bits|العينات والبتات
Voltar à faixa|Back to track|返回曲目|ट्रैक पर लौटें|Volver a la pista|العودة إلى المقطوعة
Sinal da faixa|Track signal|曲目信号|ट्रैक सिग्नल|Señal de la pista|إشارة المقطوعة
Nível máximo|Peak level|峰值电平|अधिकतम स्तर|Nivel máximo|مستوى الذروة
Margem até 0 dBFS|Headroom to 0 dBFS|距 0 dBFS 的余量|0 dBFS तक का हेडरूम|Margen hasta 0 dBFS|الهامش حتى 0 dBFS
Taxa média|Average bitrate|平均比特率|औसत बिटरेट|Tasa media|معدل البت المتوسط
Tamanho do arquivo|File size|文件大小|फ़ाइल का आकार|Tamaño del archivo|حجم الملف
Formato|Format|格式|फ़ॉर्मैट|Formato|التنسيق
Dados da fonte indisponíveis|Source data unavailable|源数据不可用|स्रोत डेटा उपलब्ध नहीं है|Datos de la fuente no disponibles|بيانات المصدر غير متاحة
Sinal recebido|Received signal|接收信号|प्राप्त सिग्नल|Señal recibida|الإشارة المستقبلة
Original|Original|原始|मूल|Original|الأصلي
Comparar formatos|Compare formats|比较格式|फ़ॉर्मैट की तुलना करें|Comparar formatos|مقارنة التنسيقات
Detalhes do arquivo|File details|文件详情|फ़ाइल का विवरण|Detalles del archivo|تفاصيل الملف
Sem sinal|No signal|无信号|कोई सिग्नल नहीं|Sin señal|لا توجد إشارة
Mono|Mono|单声道|मोनो|Mono|أحادي
Energia|Energy|能量|ऊर्जा|Energía|الطاقة
Tempo por batida|Time per beat|每拍时长|प्रति बीट समय|Tiempo por pulso|الزمن لكل نبضة
Na soma mono, os dois lados tocam o mesmo sinal.|In mono sum, both sides play the same signal.|单声道合成时，左右两侧播放相同信号。|मोनो सम में दोनों तरफ़ एक ही सिग्नल बजता है।|En la suma mono, ambos lados reproducen la misma señal.|في الجمع الأحادي، يصدر الجانبان الإشارة نفسها.
Os canais ocupam lados opostos. No centro, ouça o que muda entre eles.|The channels occupy opposite sides. In the center, hear what changes between them.|两个声道分居两侧。居中聆听它们之间的差异。|चैनल विपरीत तरफ़ हैं। बीच में सुनें कि उनमें क्या बदलता है।|Los canales ocupan lados opuestos. En el centro, escucha lo que cambia entre ellos.|تشغل القناتان جانبين متقابلين. استمع في الوسط إلى ما يختلف بينهما.
Picos e volume|Peaks and loudness|峰值与响度|पीक और लाउडनेस|Picos y volumen|القمم وعلو الصوت
Ritmo dos ataques|Attack rhythm|起音节奏|अटैक की लय|Ritmo de los ataques|إيقاع الهجمات
Tamanho|Size|大小|आकार|Tamaño|الحجم
Ponto atual|Current point|当前位置|वर्तमान बिंदु|Punto actual|النقطة الحالية
Nos últimos 5 s|Over the last 5 s|最近 5 秒|पिछले 5 सेकंड में|En los últimos 5 s|خلال آخر 5 ثوانٍ
Amostras/s|Samples/s|采样/秒|सैंपल/सेकंड|Muestras/s|عينة/ثانية
Canal único|Single channel|单声道|एकल चैनल|Canal único|قناة واحدة
Este gráfico mostra a energia de graves, médios e agudos no trecho em reprodução.|This chart shows the energy of bass, mids, and treble in the playing segment.|此图显示正在播放片段中低音、中音和高音的能量。|यह ग्राफ़ चल रहे हिस्से में बास, मिड और ट्रेबल की ऊर्जा दिखाता है।|Este gráfico muestra la energía de graves, medios y agudos en el fragmento que se reproduce.|يعرض هذا الرسم طاقة الترددات المنخفضة والمتوسطة والعالية في المقطع الجاري تشغيله.
Mais agudos|More treble|更多高音|ज़्यादा ट्रेबल|Más agudos|ترددات عالية أكثر
Menos agudos|Less treble|更少高音|कम ट्रेबल|Menos agudos|ترددات عالية أقل
Ouvir em 8 bits|Listen at 8-bit|以 8 位聆听|8-बिट में सुनें|Escuchar en 8 bits|استمع بدقة 8 بت
Ouvir em 8 kHz|Listen at 8 kHz|以 8 kHz 聆听|8 kHz पर सुनें|Escuchar a 8 kHz|استمع بتردد 8 كيلوهرتز
Pico da faixa|Track peak|曲目峰值|ट्रैक पीक|Pico de la pista|ذروة المقطوعة
Somente a parte comum aos dois canais fica no centro.|Only the part common to both channels stays in the center.|只有两个声道共有的部分留在中央。|केवल दोनों चैनलों का साझा हिस्सा बीच में रहता है।|Solo la parte común a ambos canales queda en el centro.|يبقى في الوسط الجزء المشترك بين القناتين فقط.
Um canal|One channel|一个声道|एक चैनल|Un canal|قناة واحدة
Dois canais|Two channels|两个声道|दो चैनल|Dos canales|قناتان
Música em reprodução|Music playing|正在播放的音乐|चलता संगीत|Música en reproducción|الموسيقى قيد التشغيل
Frequências dominantes|Dominant frequencies|主导频率|प्रमुख आवृत्तियाँ|Frecuencias dominantes|الترددات السائدة
Intervalo entre batidas|Time between beats|拍间间隔|बीट्स के बीच का अंतराल|Intervalo entre pulsos|الفاصل بين النبضات
Como o áudio é gravado|How audio is recorded|音频如何录制|ऑडियो कैसे रिकॉर्ड होता है|Cómo se graba el audio|كيفية تسجيل الصوت
Detalhe|Detail|详情|विवरण|Detalle|التفصيل
Deslize para comparar|Slide to compare|滑动以比较|तुलना के लिए स्लाइड करें|Desliza para comparar|اسحب للمقارنة
`.trim().split('\n').map(line=>{const cells=line.split('|');return [cells[0],cells];}));
 const locale=()=>window.PutsI18n?.language||'pt-BR';
 const t=source=>rows.get(source)?.[languages.indexOf(locale())]??source;
 const concepts=new Map('Bumbo|Caixa|Voz|Brilho|Graves|Médios|Agudos|Oitavas|Linear|Três Lás|BPM|Mediana|Ataques|Espectro|Ritmo|Estéreo|Diferença|Correlação|Intervalo|Pico|Nível RMS|Centroide|Fator de crista|Limite de 85%|Soma mono|Entrada|Saída|Análise|Estúdio|Estatísticas|Nyquist|Original|Estádio|Seco|Sala|Arena|Player|Esquerda|Direita|Frequência|Intensidade|confiança|batidas/s|Pulso incerto|Acumulado|Histórico|Amostras'.split('|').map(s=>[s,s.toLowerCase()]));
 concepts.set('Log','octaves');
 concepts.set('Pulso incerto','incerto');concepts.set('E','esquerda');concepts.set('D','direita');concepts.set('Amostras','amostras');
 // Arrow directions describe the plotted data, including in RTL locales.
 function axis(quantity,kind='Linear'){
  return t(quantity)+' ('+t(kind).toLocaleLowerCase(locale())+')';
 }
 function axes(...items){
  return items.filter(Boolean).map(item=>locale()==='ar'?'\u2066'+item+'\u2069':item).join('    ');
 }
 function label(value){
  if(typeof value!=='string')return value;
  if(value==='E'||value==='D')return locale()==='pt-BR'?value:value==='E'?'L':'R';
  if(rows.has(value))return t(value);
  if(/^[▶⇄↺]/u.test(value))return value[0]+' '+t(value.slice(1).trim());
  return value;
 }
 // Numeric axes always progress from left to right, including in Arabic.
 function isolateNumbers(value){
  if(typeof value!=='string'||locale()!=='ar'||!/[ء-ي]/u.test(value))return value;
  return value.replace(/[−+–-]?\d[\d.,٫٬:–−]*(?:\s*(?:k?Hz|dBFS|dB|ms|bps|bit|s|%))?(?:\s*=\s*\d[\d,.٫٬]*)?/gu,s=>'\u2066'+s+'\u2069');
 }
 function direction(value){return locale()==='ar'&&/[\u0600-\u064a]/.test(value)?'rtl':'ltr';}
 function lines(g,content,width){
  const parts=locale()==='zh-CN'?(content.match(/[a-zA-Z0-9.,%]+|./gu)||[]):content.split(/(\s+)/u);
  const out=[];let line='';
  for(const item of parts){
   if(line.trim()&&g.measureText(line+item).width>width&&!/^[，。？！、]/u.test(item)){
    out.push(line.trim());line='';
   }
   line+=item;
  }
  if(line.trim())out.push(line.trim());return out;
 }
 function nameOf(item,v){
  const id=item.id,n=Number(id.match(/\d+$/)?.[0]);
  if(id==='help')return t(v.help?'Fechar ajuda':'Ajuda · setas e Enter');
  if(item.label==='Float32')return t('Float 32');
  if(item.label!=null)return label(item.label);
  if(id.startsWith('lane'))return t(id[4]==='1'?'Frequência':'Intensidade')+' '+t(['Esquerda','Diferença','Direita','mono'][+id[5]]);
  if(id.startsWith('eq'))return RepriseAudio.centers[n]+' Hz · '+v.fx.eq[n]+' dB';
  return t(({nextStats:v.stat>=7?'← Níveis':'Mais medidas →',explain:'Abrir medida',probe:'Explorar frequências',summaryProbe:'Medir',releaseProbe:'Desfazer seleção'})[id]||id);
 }
 // Mark the control, never the mouse position. On a plot the browser's
 // cursor gives one hint, even when the visualizer is paused.
 function hoverLight(canvas){
  const light=document.createElement('span');
  light.className='reprise-hover';
  light.setAttribute('aria-hidden','true');light.hidden=true;
  canvas.after(light);
  let lastBox,lastPosition,onPlot=false,nextTap=0;
  function show(item,bounds,width,height,pressed){
   const point=item?.cue==='point';
   if(point!==onPlot){
    onPlot=point;
    // Gliding through adjacent lanes or skimming a label is one visit.
    if(point)canvas.dataset.reprisePoint=!pressed&&performance.now()>=nextTap?'tap':'still';
    else{
     delete canvas.dataset.reprisePoint;
     nextTap=performance.now()+800;
    }
   }
   if(pressed&&point&&canvas.dataset.reprisePoint==='tap')canvas.dataset.reprisePoint='still';
   if(!item||point||pressed){
    if(!light.hidden)light.hidden=true;
    return;
   }
   const {cue='button',ink='#71e5cb'}=item;
   const sx=bounds.width/width,sy=bounds.height/height;
   const box=item.mark||item;
   const x=box.x*sx,y=box.y*sy,w=box.w*sx,h=box.h*sy;
   const size=[item.id,cue,ink,w,h,item.radius].join('/');
   if(size!==lastBox){
    light.dataset.target=item.id;light.dataset.cue=cue;
    light.style.color=ink;light.style.width=w+'px';light.style.height=h+'px';
    light.style.borderRadius=item.radius==null?'':item.radius*sy+'px';
    lastBox=size;
   }
   const position='translate('+x+'px,'+y+'px)'+(item.angle?' rotate('+item.angle+'rad)':'');
   if(position!==lastPosition)light.style.transform=lastPosition=position;
   if(light.hidden)light.hidden=false;
  }
  return {show,dispose(){delete canvas.dataset.reprisePoint;light.remove();}};
 }
 // A parallel native control list for assistive technology. It does not
 // cover the plot or intercept pointer input. Reuse nodes to preserve focus.
 function access(v,canvas){
  const host=document.getElementById('reprise-tools');
  if(!host||!canvas)return;
  const light=hoverLight(canvas);
  const root=document.createElement('div'),live=document.createElement('span');
  root.dataset.i18nIgnore='';root.className='reprise-access';root.setAttribute('role','group');
  live.setAttribute('role','status');live.setAttribute('aria-atomic','true');root.append(live);host.append(root);
  const nodes=new Map(),prior=canvas.getAttribute('aria-label');
  let status='',lastKey='',lastUpdate=0;
  function focus(id){
   const index=v.actions.findIndex(o=>o.id===id);
   if(index<0)return;
   v.focus=index;v.focusId=id;v.dirty=true;
  }
  root.addEventListener('focusin',e=>{if(e.target.dataset.action)focus(e.target.dataset.action);});
  root.addEventListener('focusout',()=>{v.focus=-1;v.focusId=null;v.dirty=true;});
  root.addEventListener('click',e=>{
   const id=e.target.dataset.action;
   if(!id)return;
   e.stopPropagation();
   if(id==='closeTerm'||id==='relatedTerm'||id.startsWith('term-')){
    const guide=v.guide;
    guide.pin=id==='closeTerm'?null:id==='relatedTerm'?guide.related():guide.targets.find(o=>o.id===id.slice(5));
    guide.keyboard=!!guide.pin;v.dirty=true;syncLink(v);
    if(!guide.pin)nodes.get('help')?.focus({preventScroll:true});
    return;
   }
   focus(id);
   const item=v.actions.find(o=>o.id===id);
   if(item&&!item.href){item.run();v.dirty=true;syncLink(v);}
  });
  // A direct link can leave focus on the document, outside the canvas
  // and its native buttons. Reuse the normal dismissal order while paused.
  function leaveRide(e){
   if(e.key!=='Escape'||e.defaultPrevented||e.target!==document.body||
      v.page!=='route'||!v.routeFull||!canvas.isConnected||document.fullscreenElement||
      document.querySelector('dialog[open],#visual-screen.immersive,:popover-open'))return;
   e.preventDefault();
   v.accessKey=e.key;v.dirty=true;
  }
  window.addEventListener('keydown',leaveRide);
  root.addEventListener('keydown',e=>{
   // Native buttons already synthesize one click. Do not send the same
   // keystroke to the canvas while a mouse is still over the plot.
   if(e.key==='Enter'||e.key===' '){e.stopPropagation();return;}
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   // Keep the native tab stop. Moving focus to the canvas restarts Tab
   // at the page's skip link and loses the user's place in the panel.
   if(!v.help&&e.target.dataset.action?.startsWith('ioBand')&&['ArrowLeft','ArrowRight'].includes(e.key)){
    const index=+e.target.dataset.action.at(-1)+(e.key==='ArrowRight'?1:-1);
    nodes.get('ioBand'+index)?.focus({preventScroll:true});return;
   }
   if(!v.help&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
    const buttons=[...root.querySelectorAll('button,a')],i=buttons.indexOf(e.target);
    buttons[(i+buttons.length+(e.key==='ArrowUp'?-1:1))%buttons.length]?.focus({preventScroll:true});
    return;
   }
   focus(e.target.dataset.action);
   v.accessKey=e.key;v.dirty=true;
  });
  function sync(now){
   const k=[locale(),v.focusId,v.focus<0,v.pulseState,v.caption?.key,v.page,v.doc?.scene,v.help,v.actions.length,v.stat,v.monitor,v.fx.pitch,!!v.fx.band,v.fx.bypass,v.fx.preventClip,v.measureIO,v.studioView,v.studioHistory?.length,v.windowMode,v.floor,v.tempoScale,v.axis,v.band,v.toneLens?.locked,v.exampleKhz,v.fx.rate,v.fx.bits,v.fx.room,v.fx.echo,v.fx.lowpass,v.fx.muffle,v.fx.phone,v.speaker,v.introPin?.id,v.introPin?.from,v.introKey?.from,v.quality,v.eqIndex,v.fx.eq.join(','),v.guide.box?.id,v.caption?.id,v.probe?.locked&&v.probe.from,v.zoom].join('/');
   if(k===lastKey&&now-lastUpdate<650)return;
   // A pointer action can change state after this frame's controls were drawn.
   lastKey=v.dirty?null:k;lastUpdate=now;
   const active=document.activeElement;
   const focused=root.contains(active)?active.dataset.action:null;
   const desc=t('Ajuda · setas e Enter');
   const name=(window.PutsI18n?.t('Por Dentro do Som')||'Por Dentro do Som')+' · '+desc;
   if(canvas.getAttribute('aria-label')!==name)canvas.setAttribute('aria-label',name);
   if(root.getAttribute('aria-label')!==desc)root.setAttribute('aria-label',desc);
   const keep=new Set();
   let previous=live;
   // Mirror the actual help mode. Tab reaches definitions, the related
   // concept and both exits without accidentally running a covered control.
   const guide=v.guide;
   const items=v.help?v.actions.filter(a=>a.id==='help'):v.actions.slice();
   if(guide.pin&&guide.box){
    const related=guide.words.ids.get(guide.box.related);
    items.splice(1,0,{id:'closeTerm',label:t('Fechar explicação')});
    if(related)items.splice(2,0,{id:'relatedTerm',label:related.title});
   }
   if(v.help){
    const terms=new Map(guide.targets.map(o=>[o.id,guide.words.ids.get(o.id)]));
    for(const [id,entry] of terms)if(entry)items.push({id:'term-'+id,label:entry.title});
   }
   for(const a of items){
    if(a.id==='summaryProbe'||/^key\d/.test(a.id))continue;
    const id=a.id;keep.add(id);
    let b=nodes.get(id);
    if(!b){
     b=document.createElement(a.href?'a':'button');
     if(a.href){b.target='_blank';b.rel='noopener noreferrer';}else b.type='button';
     b.dataset.action=id;nodes.set(id,b);
    }
    if(a.href&&b.getAttribute('href')!==a.href)b.href=a.href;
    if(previous.nextSibling!==b){
     if(b.parentNode===root&&root.moveBefore)root.moveBefore(b,previous.nextSibling);
     else previous.after(b);
    }
    previous=b;
    const name=nameOf(a,v);
    if(b.textContent!==name)b.textContent=name;
    if(a.active==null)b.removeAttribute('aria-pressed');
    else if(b.getAttribute('aria-pressed')!==String(!!a.active))b.setAttribute('aria-pressed',!!a.active);
   }
   for(const [id,b] of nodes)if(!keep.has(id)){b.remove();nodes.delete(id);}
   // A chapter redraw can reorder controls or replace one (e.g. Play → Solo).
   // Keep Tab and the visible canvas outline on the same logical control.
   if(focused){
    const replacement={playExample:'isolate',isolate:'playExample',releaseProbe:'probe',closeTerm:'help'};
    const chapter=nodes.get(v.page==='anatomy'?'chapter'+v.doc?.scene:v.page);
    const fromHelp=focused==='relatedTerm'||focused==='closeTerm'||focused.startsWith('term-');
    const next=(focused==='help'&&guide.keyboard&&guide.pin&&nodes.get('relatedTerm'))||
     ((focused.startsWith('chapter')||focused==='route')&&v.focus<0&&chapter)||nodes.get(focused)||
     (fromHelp&&nodes.get('help'))||nodes.get(replacement[focused])||chapter||nodes.get('help');
    if(next&&document.activeElement!==next)next.focus({preventScroll:true});
    if(next&&v.focus<0)focus(next.dataset.action);
   }
   const box=v.guide.box,entry=box&&RepriseGuide.entries?.get(v.guide.key);
   const caption=(v.page==='anatomy'||v.page==='stats')&&v.caption?.lines?.map(t).join(' · ')||'';
   const scales=v.scaleLabels.join('. ');
   const info=box?[box.title,box.description||entry?.description,box.scales].filter(Boolean).join(' · '):[v.readout,scales,caption].filter(Boolean).join('. ');
   const marker=[v.page,v.readout===t('Preparando o áudio…'),scales,v.doc?.scene,v.caption?.key,v.caption?.id,v.insert?.connected,v.id==='demo',v.focusId,box?.id,v.help,v.band,v.tempoScale,v.axis,v.floor,v.zoom,v.pulseState,v.probe?.locked&&v.probe.from,v.stat,v.monitor,v.stereoPoint?.index,v.fx.pitch,v.fx.band?.lo,v.fx.bypass,v.fx.preventClip,v.measureIO,v.studioView,v.studioHistory?.length,v.eqIndex,v.fx.eq.join(','),v.fx.room,v.fx.echo,v.fx.lowpass,v.fx.muffle,v.fx.phone,v.speaker,v.introPin?.id,v.introPin?.from,v.introKey?.from,v.quality,v.toneLens?.locked,v.exampleKhz,v.fx.rate,v.fx.bits,v.windowMode,locale()].join('/');
   // Studio actions update the EQ after drawing. Announce the next frame's
   // description instead of pairing new gains with the previous explanation.
   if(status!==marker&&!(v.page==='studio'&&v.dirty)){
    status=marker;
    const spoken=document.activeElement===canvas&&nodes.get(v.focusId)?.textContent;
    live.textContent=[spoken,info].filter(Boolean).join('. ');
   }
  }
  return {sync,hover:light.show,dispose(){window.removeEventListener('keydown',leaveRide);light.dispose();root.remove();if(prior===null)canvas.removeAttribute('aria-label');else canvas.setAttribute('aria-label',prior);}};
 }
 // Distinct hues with increasing luminance from bass to treble.
 // Channel indicators and player controls have their own colors.
 const frequencyColors=Object.freeze(['#ff4399','#26ccff','#ceff36']);
 const frequencyIndex=hz=>hz<250?0:hz<2048?1:2;
 // Only committed selections belong in a link. Keep the names independent of
 // locale, canvas coordinates, the playback clock and the current audio source.
 const chapters=['espectro','ritmo',null,'estereo','bpm'];
 const pages={intro:'intro',route:'pista',info:'qualidade',studio:'estudio',stats:'estatisticas'};
 const effects=['echo','lowpass','muffle','phone','bypass'];
 function restoreLink(v,params){
  const get=k=>params.get('reprise-'+k);
  const one=(k,values)=>values.find(value=>String(value)===get(k));
  function number(k,max,integer=true){
   const raw=get(k);
   if(!/^\d{1,9}(?:\.\d{1,9})?$/.test(raw))return;
   const n=Number(raw);
   if(n<=max&&(!integer||Number.isInteger(n)))return n;
  }
  const tab=get('tab')||'intro',scene=chapters.indexOf(tab);
  v.page=scene>=0?'anatomy':Object.keys(pages).find(key=>pages[key]===tab)||'intro';
  v.initialScene=scene>=0?scene:0;
  v.help=get('help')==='1';
  const term=v.guide.words.ids.get(get('term'));
  if(term)v.linkTerm={term,anchor:v.guide.words.ids.get(get('anchor'))||term};
  const bin=number('bin',RepriseProfile.B-1);
  if(v.page==='intro'){
   const speaker=number('speaker',2);
   if(speaker!=null)v.introPin={id:'introBand'+speaker,speaker};
   else if(bin!=null)v.linkBin={bin,age:number('age',1,false)};
  }else if(scene===0){
   v.floor=one('floor',[48,78])??78;
   if(bin!=null)v.linkBin={bin};
   else v.band=number('band',6);
   v.linkZoom=get('zoom')==='1';
   v.linkSolo=get('solo')==='1';
  }else if(scene===1)v.speaker=number('speaker',2);
  else if(scene===3){
   v.monitor=one('monitor',['left','right','side','mono']);
   const channel=number('channel',2);
   if(bin!=null&&channel!=null)v.stereoPoint={index:bin,channel};
  }else if(scene===4)v.tempoScale=get('scale')==='linear'?1:0;
  else if(v.page==='route'){
   v.routeFull=get('view')==='full';
   const ride=one('ride',[0,1]);
   if(ride!=null)v.routeDual=!!ride;
   v.linkRoute={pin:number('pin',1e8,false),legend:number('legend',2)};
  }else if(v.page==='stats'){
   v.stat=number('stat',12)??0;
   v.windowMode=one('window',['5','30','total'])??'5';
  }else if(v.page==='info'){
   v.qualityDetail=get('view')==='samples';
   if(v.qualityDetail){
    v.exampleKhz=number('tone',3)??0;
    v.linkLens=number('lens',1e8,false);
   }
  }else if(v.page==='studio'){
   v.studioView=one('view',['equalizer','effects'])||'profiles';
   v.measureIO=get('io')==='1';
   if(v.studioView==='equalizer')v.eqIndex=number('eq-band',v.fx.eq.length-1);
  }
  // The rack continues to affect other tabs. Accept only settings the
  // controls can produce, never a file name, source URL or arbitrary patch.
  const fx=v.fx,eq=get('eq');
  if(eq&&eq.length<=40){
   const gains=eq.split(',');
   if(gains.length===fx.eq.length&&gains.every(n=>/^-?\d{1,2}$/.test(n)&&Math.abs(+n)<=12))fx.eq=gains.map(Number);
  }
  for(const key of effects)fx[key]=get(key)==='1';
  fx.room=number('room',RepriseAudio.rooms.length-1)??0;
  fx.preventClip=get('protect')!=='0';
  const rate=one('rate',[8000,24000])||0,bits=one('bits',[8,16])||0;
  if(rate||bits)v.linkPCM={rate,bits};
 }
 function syncLink(v){
  const {page,fx,guide}=v,scene=page==='anatomy'?v.doc?.scene??v.initialScene:null;
  const state={tab:pages[page]||chapters[scene]};
  if(v.controls==='shown')state.controls='shown';
  if(v.help)state.help=1;
  if(guide.pin){
   state.term=guide.pin.id;
   if(guide.pin.anchor)state.anchor=guide.words.entries.get(guide.pin.anchor)?.id;
  }else if(v.linkTerm){
   state.term=v.linkTerm.term.id;
   if(v.linkTerm.anchor!==v.linkTerm.term)state.anchor=v.linkTerm.anchor.id;
  }
  if(page==='intro'){
   state.speaker=v.introPin?.speaker;
   state.bin=v.introPin?.from??v.linkBin?.bin;
   const age=v.introPin?.age??v.linkBin?.age;
   if(age!=null)state.age=+age.toFixed(6);
  }else if(scene===0){
   if(v.floor!==78)state.floor=v.floor;
   state.band=v.band;
   state.bin=v.probe?.locked?v.probe.from:v.linkBin?.bin;
   if(v.zoom||v.linkZoom)state.zoom=1;
   if(fx.band||v.linkSolo)state.solo=1;
  }else if(scene===1)state.speaker=v.speaker;
  else if(scene===3){
   state.monitor=v.monitor;
   state.bin=v.stereoPoint?.index;
   state.channel=v.stereoPoint?.channel;
  }else if(scene===4&&v.tempoScale)state.scale='linear';
  else if(page==='route'){
   if(v.routeFull)state.view='full';
   if(v.routeDual!=null)state.ride=+v.routeDual;
   const route=v.route||v.linkRoute;
   if(route?.pin!=null)state.pin=+route.pin.toFixed(6);
   if(route?.legend)state.legend=route.legend;
  }else if(page==='stats'){
   if(v.stat)state.stat=v.stat;
   if(v.windowMode!=='5')state.window=v.windowMode;
  }else if(page==='info'&&v.qualityDetail){
   state.view='samples';
   if(v.exampleKhz)state.tone=v.exampleKhz;
   state.lens=v.toneLens?.locked?+(v.toneLens.origin+v.toneLens.seconds).toFixed(6):v.linkLens;
  }else if(page==='studio'){
   if(v.studioView!=='profiles')state.view=v.studioView;
   if(v.measureIO)state.io=1;
   state['eq-band']=v.eqIndex;
  }
  if(fx.eq.some(Boolean))state.eq=fx.eq.join(',');
  for(const key of effects)if(fx[key])state[key]=1;
  if(!fx.preventClip)state.protect=0;
  if(fx.room)state.room=fx.room;
  const {rate,bits}=v.linkPCM||fx;
  if(rate)state.rate=rate;
  if(bits)state.bits=bits;
  const key=JSON.stringify(state);
  if(key!==v.lastLink&&window.PresetLinks?.updateReprise(state))v.lastLink=key;
 }
 window.RepriseInterface={restoreLink,syncLink,frequencyColors,frequencyIndex,languages,rows,locale,t,concepts,axis,axes,label,isolateNumbers,direction,lines,access};
})();
