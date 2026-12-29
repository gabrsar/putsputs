// Loaded only for Reprise. Same locale and column order as PutsI18n.
(()=>{
 'use strict';
 const languages=['pt-BR','en','zh-CN','hi','es','ar'];
 const rows=new Map(`
Acelerando|Accelerating|加速中|गति बढ़ रही है|Acelerando|تزداد السرعة
Desacelerando|Slowing down|减速中|गति घट रही है|Desacelerando|تتباطأ السرعة
Estável|Stable|稳定|स्थिर|Estable|مستقر
Tendência incerta|Uncertain trend|趋势不明|रुझान अस्पष्ट|Tendencia incierta|اتجاه غير واضح
Espectrograma|Spectrogram|频谱图|स्पेक्ट्रोग्राम|Espectrograma|مخطط الطيف
Batidas|Beats|节拍|बीट्स|Pulsos|النبضات
Cada linha vertical marca uma batida. Quanto mais próximas as linhas, mais rápido o pulso.|Each vertical line marks a beat. Closer lines mean a faster pulse.|每条竖线代表一拍。线越密，节奏越快。|हर खड़ी रेखा एक बीट दर्शाती है। रेखाएँ जितनी पास होंगी, ताल उतनी तेज़ होगी।|Cada línea vertical marca un pulso. Cuanto más juntas están las líneas, más rápido es el ritmo.|يمثّل كل خط عمودي نبضة. كلما تقاربت الخطوط زادت سرعة النبض.
Transformada rápida de Fourier|Fast Fourier transform|快速傅里叶变换|फ़ास्ट फ़ूरियर ट्रांसफ़ॉर्म|Transformada rápida de Fourier|تحويل فورييه السريع
A FFT separa a onda e mede a força de cada frequência.|The FFT separates the wave into frequencies and measures the strength of each.|FFT 将波分解为不同频率并测量各频率的强度。|FFT तरंग को आवृत्तियों में बाँटकर हर आवृत्ति की ताकत मापता है।|La FFT separa la onda y mide la intensidad de cada frecuencia.|يفصل FFT الموجة إلى ترددات ويقيس قوة كل منها.
Neste exemplo, três frequências formam uma onda.|In this example, three frequencies form a wave.|本例中，三个频率组成一个波。|इस उदाहरण में तीन आवृत्तियाँ मिलकर एक तरंग बनाती हैं।|En este ejemplo, tres frecuencias forman una onda.|في هذا المثال، تشكل ثلاثة ترددات موجة واحدة.
Cada frequência cria um pico. As linhas anteriores recuam com o tempo.|Each frequency creates a peak. Earlier lines recede over time.|每个频率产生一个峰。先前的线条随时间向后移去。|हर आवृत्ति एक शिखर बनाती है। समय के साथ पिछली रेखाएँ पीछे जाती हैं।|Cada frecuencia crea un pico. Las líneas anteriores retroceden con el tiempo.|ينشئ كل تردد قمة. تتراجع الخطوط السابقة مع مرور الوقت.
Wikipédia ↗|Wikipedia ↗|维基百科 ↗|विकिपीडिया ↗|Wikipedia ↗|ويكيبيديا ↗
Estatísticas|Statistics|统计数据|आँकड़े|Estadísticas|إحصاءات
Analisando…|Analyzing…|正在分析…|विश्लेषण हो रहा है…|Analizando…|جارٍ التحليل…
Abafado|Muffled|闷声|दबी आवाज़|Apagado|صوت مكتوم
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
Explorar →|Explore →|探索 →|देखें →|Explorar →|استكشف ←
Tempo|Time|时间|समय|Tiempo|الزمن
Amplitude|Amplitude|振幅|आयाम|Amplitud|السعة
Clique novamente ou fora do gráfico para voltar.|Click again or outside the plot to zoom out.|再次点击或点击图表外部可缩小。|ज़ूम घटाने के लिए दोबारा या ग्राफ़ के बाहर क्लिक करें।|Vuelve a hacer clic o haz clic fuera del gráfico para alejarte.|انقر مرة أخرى أو خارج الرسم للتصغير.
Aponte para Bumbo ou Voz para ouvir a faixa. Clique para aproximar.|Hover over Kick or Voice to hear that band. Click to zoom in.|将鼠标悬停在底鼓或人声上试听该频段。点击可放大。|वह बैंड सुनने के लिए किक या आवाज़ पर कर्सर रखें। ज़ूम करने के लिए क्लिक करें।|Pasa el cursor sobre Bombo o Voz para oír esa banda. Haz clic para ampliar.|مرّر المؤشر فوق الطبل الكبير أو الصوت البشري لسماع النطاق. انقر للتكبير.
Aponte para uma região ou clique para aproximar.|Hover over a region or click to zoom in.|将鼠标悬停在某个区域上，或点击放大。|किसी हिस्से पर कर्सर रखें या ज़ूम करने के लिए क्लिक करें।|Pasa el cursor por una zona o haz clic para ampliar.|مرّر المؤشر فوق منطقة أو انقر للتكبير.
Ative ▶ Estéreo. Passe por cima, pelo centro ou por baixo para comparar os canais.|Play in stereo. Hover above, across the middle or below to compare channels.|开启 ▶ 立体声。将鼠标移到上方、中间或下方来比较声道。|▶ स्टीरियो चलाएँ। चैनलों की तुलना के लिए कर्सर ऊपर, बीच में या नीचे रखें।|Activa ▶ Estéreo. Pasa el cursor por arriba, por el centro o por abajo para comparar los canales.|شغّل ▶ الاستريو. مرّر المؤشر في الأعلى أو الوسط أو الأسفل لمقارنة القنوات.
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
níveis|levels|级|स्तर|niveles|مستويات
Níveis|Levels|电平|स्तर|Niveles|المستويات
Personalizado|Custom|自定义|कस्टम|Personalizado|مخصّص
Neutro|Flat|平直|फ़्लैट|Plano|مسطّح
Balanço|Balance|平衡|संतुलन|Balance|التوازن
Corpo|Body|厚度|भराव|Cuerpo|الامتلاء
Presença|Presence|临场感|उपस्थिति|Presencia|الحضور
Eco|Echo|回声|गूँज|Eco|صدى
Passa-baixas|Low pass|低通|लो-पास|Paso bajo|تمرير منخفض
Arraste no gráfico para cortar ou reforçar cada faixa.|Drag on the graph to cut or boost each band.|拖动图表上的点可衰减或增强各频段。|हर बैंड को घटाने या बढ़ाने के लिए ग्राफ़ पर खींचें।|Arrastra en el gráfico para atenuar o realzar cada banda.|اسحب على الرسم لخفض كل نطاق أو تعزيزه.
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
Reprise precisa de WebGL 2|Reprise requires WebGL 2|Reprise 需要 WebGL 2|Reprise के लिए WebGL 2 ज़रूरी है|Reprise requiere WebGL 2|يتطلب Reprise دعم WebGL 2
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
 concepts.set('Pulso incerto','incerto');concepts.set('E','esquerda');concepts.set('D','direita');concepts.set('Amostras','amostras');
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
  return t(({nextStats:v.stat>=7?'← Níveis':'Mais medidas →',explain:'Abrir medida',compareAxis:'Comparar escalas',scaleExample:'Três Lás',probe:'Explorar frequências',summaryProbe:'Medir',releaseProbe:'Desfazer seleção'})[id]||id);
 }
 // A parallel native control list for assistive technology. It does not
 // cover the plot or intercept pointer input. Reuse nodes to preserve focus.
 function access(v,canvas){
  const host=document.getElementById('reprise-tools');
  if(!host||!canvas)return;
  const root=document.createElement('div'),live=document.createElement('span');
  root.dataset.i18nIgnore='';root.className='reprise-access';root.setAttribute('role','group');
  live.setAttribute('role','status');live.setAttribute('aria-atomic','true');root.append(live);host.prepend(root);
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
    guide.keyboard=!!guide.pin;v.dirty=true;
    if(!guide.pin)nodes.get('help')?.focus({preventScroll:true});
    return;
   }
   focus(id);
   const item=v.actions.find(o=>o.id===id);
   if(item&&!item.href){item.run();v.dirty=true;}
  });
  root.addEventListener('keydown',e=>{
   // Native buttons already synthesize one click. Do not send the same
   // keystroke to the canvas while a mouse is still over the plot.
   if(e.key==='Enter'||e.key===' '){e.stopPropagation();return;}
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Escape'].includes(e.key))return;
   e.preventDefault();e.stopPropagation();
   // Keep the native tab stop. Moving focus to the canvas restarts Tab
   // at the page's skip link and loses the user's place in the panel.
   if(!v.help&&(e.key==='ArrowUp'||e.key==='ArrowDown')){
    const buttons=[...root.querySelectorAll('button,a')],i=buttons.indexOf(e.target);
    buttons[(i+buttons.length+(e.key==='ArrowUp'?-1:1))%buttons.length]?.focus({preventScroll:true});
    return;
   }
   focus(e.target.dataset.action);
   v.accessKey=e.key;v.dirty=true;
  });
  function sync(now){
   const k=[locale(),v.focusId,v.focus<0,v.pulseState,v.caption?.key,v.page,v.doc?.scene,v.help,v.actions.length,v.stat,v.monitor,v.fx.pitch,!!v.fx.band,v.fx.bypass,v.windowMode,v.floor,v.axis,v.band,v.fx.rate,v.fx.bits,v.fx.room,v.fx.echo,v.fx.lowpass,v.fx.muffle,v.fx.phone,v.speaker,v.quality,v.eqIndex,v.fx.eq.join(','),v.guide.box?.id,v.caption?.id,v.probe?.locked&&v.probe.from,v.zoom].join('/');
   if(k===lastKey&&now-lastUpdate<650)return;
   // A pointer action can change state after this frame's controls were drawn.
   lastKey=v.dirty?null:k;lastUpdate=now;
   const active=document.activeElement;
   const focused=root.contains(active)?active.dataset.action:null;
   const desc=t('Ajuda · setas e Enter');
   if(canvas.getAttribute('aria-label')!=='Reprise · '+desc)canvas.setAttribute('aria-label','Reprise · '+desc);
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
     (focused.startsWith('chapter')&&v.focus<0&&chapter)||nodes.get(focused)||
     (fromHelp&&nodes.get('help'))||nodes.get(replacement[focused])||chapter||nodes.get('help');
    if(next&&document.activeElement!==next)next.focus({preventScroll:true});
    if(next&&v.focus<0)focus(next.dataset.action);
   }
   const box=v.guide.box,entry=box&&RepriseGuide.entries?.get(v.guide.key);
   const caption=(v.page==='anatomy'||v.page==='stats')&&v.caption?.lines?.map(t).join(' · ')||'';
   const info=box?[box.title,box.description||entry?.description].filter(Boolean).join(' · '):[v.readout,caption].filter(Boolean).join('. ');
   const marker=[v.page,v.doc?.scene,v.caption?.key,v.caption?.id,v.insert?.connected,v.id==='demo',v.focusId,box?.id,v.help,v.band,v.axis,v.floor,v.zoom,v.pulseState,v.probe?.locked&&v.probe.from,v.stat,v.monitor,v.stereoPoint?.index,v.fx.pitch,v.fx.band?.lo,v.fx.bypass,v.fx.eq.join(','),v.fx.room,v.fx.echo,v.fx.lowpass,v.fx.muffle,v.fx.phone,v.speaker,v.quality,v.fx.rate,v.fx.bits,v.windowMode,locale()].join('/');
   if(status!==marker){
    status=marker;
    const spoken=document.activeElement===canvas&&nodes.get(v.focusId)?.textContent;
    live.textContent=[spoken,info].filter(Boolean).join('. ');
   }
  }
  return {sync,dispose(){root.remove();if(prior===null)canvas.removeAttribute('aria-label');else canvas.setAttribute('aria-label',prior);}};
 }
 window.RepriseInterface={languages,rows,locale,t,concepts,label,isolateNumbers,direction,lines,access};
})();
