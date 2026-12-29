// Contextual listening guide. Rows follow languages below. Each concept has a
// permanent id and one PT key kept for callers of the original Guide API.
// Only the localized aliases are matched in free-form captions.
(()=>{
 'use strict';
 const languages=['pt-BR','en','es','hi','ar','zh-CN'];
 const language=()=>languages.includes(window.PutsI18n?.language)?window.PutsI18n.language:'pt-BR';
 const catalog=[];
 // aliases | title | explanation. Keep examples separate from readings.
 function add(id,diagram,related,rows){
  const copy=rows.trim().split('\n').map(row=>row.split('|'));
  catalog.push({id,diagram,related,key:copy[0][0].split(',')[0].toLowerCase(),copy});
 }
 add('route','','attack',`
pista|Pista|A pista sobe nos trechos calmos e desce nos intensos. A largura acompanha os graves e cada traço marca um novo som.
road|Road|The road climbs in calm sections and descends in intense ones. Its width follows the bass, and each mark signals a new sound.
pista|Pista|La pista sube en los tramos tranquilos y baja en los intensos. El ancho sigue los graves y cada marca señala un sonido nuevo.
रास्ता|रास्ता|शांत हिस्सों में रास्ता ऊपर चढ़ता है और ज़ोरदार हिस्सों में नीचे उतरता है। चौड़ाई बास के साथ बदलती है और हर निशान नई आवाज़ की शुरुआत दिखाता है।
المسار|المسار|يصعد المسار في المقاطع الهادئة ويهبط في المقاطع القوية. يتغيّر عرضه مع قوة الجهير، وتشير كل علامة إلى صوت جديد.
道路|道路|道路在平静的段落上升，在强烈的段落下降。路宽随低音强弱变化，每条短线都标记一个新声音。
`);
 add('help','','spectrum',`
ajuda|Explore as palavras|Passe o ponteiro pelos termos. Com ? ativo, toque nas palavras sublinhadas ou use as setas e Enter. Use o botão do olho para mostrar os controles.
help|Explore the words|Point to a term. With ? on, tap an underlined word or use the arrows and Enter. Use the eye button to show the controls.
ayuda|Explora las palabras|Pasa el puntero por un término. Con ? activado, toca las palabras subrayadas o usa las flechas e Intro. Usa el botón del ojo para mostrar los controles.
मदद|शब्दों का मतलब जानें|किसी शब्द पर पॉइंटर रखें। ? चालू हो तो रेखांकित शब्द छुएँ या तीर वाली कुंजियाँ और Enter दबाएँ। कंट्रोल दिखाने के लिए आँख वाला बटन दबाएँ।
مساعدة|استكشف المصطلحات|ضع المؤشر على كلمة. عند تفعيل زر المساعدة، المس كلمة تحتها خط أو استخدم الأسهم ومفتاح الإدخال. اضغط على زر العين لإظهار عناصر التحكم.
帮助|探索这些词|将指针移到术语上。开启「?」后，可点按带下划线的词，也可用方向键和回车键。点击眼睛按钮显示控件。`);
 add('left','left','stereo',`
esquerda|E · Esquerda|Com o som ativo, passe pela faixa E. Só o lado esquerdo toca. No celular, toque uma vez para ouvir e de novo para voltar.
left|L · Left|With audio on, point to L to hear just the left side. On a phone, tap once to listen and again to return.
izquierda|L · Izquierda|Con el sonido activado, apunta a L para oír solo el lado izquierdo. En el móvil, toca una vez para escucharlo y otra para volver.
बायाँ,बाएँ|L · बायाँ चैनल|ऑडियो चालू हो तो L पर पॉइंटर रखें। सिर्फ़ बाईं ओर आवाज़ आएगी। फ़ोन पर सुनने के लिए एक बार और वापस आने के लिए दोबारा छुएँ।
اليسار,اليسرى|L · اليسار|مع تشغيل الصوت، مرّر المؤشر على L لتسمع الجانب الأيسر وحده. على الهاتف، المسها مرة للاستماع ومرة أخرى للعودة.
左声道,左侧|L · 左声道|开启声音后，把指针移到 L 上，只听左侧。在手机上，轻点一次试听，再点一次恢复。
`);
 add('right','right','stereo',`
direita|D · Direita|Com o som ativo, passe pela faixa D. Só o lado direito toca. No celular, toque uma vez para ouvir e de novo para voltar.
right|R · Right|With audio on, point to R to hear just the right side. On a phone, tap once to listen and again to return.
derecha|R · Derecha|Con el sonido activado, apunta a R para oír solo el lado derecho. En el móvil, toca una vez para escucharlo y otra para volver.
दायाँ,दाएँ|R · दायाँ चैनल|ऑडियो चालू हो तो R पर पॉइंटर रखें। सिर्फ़ दाईं ओर आवाज़ आएगी। फ़ोन पर सुनने के लिए एक बार और वापस आने के लिए दोबारा छुएँ।
اليمين,اليمنى|R · اليمين|مع تشغيل الصوت، مرّر المؤشر على R لتسمع الجانب الأيمن وحده. على الهاتف، المسها مرة للاستماع ومرة أخرى للعودة.
右声道,右侧|R · 右声道|开启声音后，把指针移到 R 上，只听右侧。在手机上，轻点一次试听，再点一次恢复。
`);
 add('rate','sample','nyquist',`
áudio,conversão,taxa,taxa de amostragem|Taxa de amostragem|Um microfone transforma vibrações em sinal elétrico. Ao gravar, medimos esse sinal a intervalos regulares. A taxa conta as medições por segundo em cada canal.
audio,conversion,sample rate,sampling rate|Sample rate|A microphone turns vibrations into an electrical signal. A recorder measures that signal at regular intervals. The sample rate counts measurements per second in each channel.
audio,conversión,muestreo,tasa de muestreo|Frecuencia de muestreo|El micrófono convierte las vibraciones en una señal eléctrica. Al grabar, se mide a intervalos regulares. La tasa indica cuántas mediciones se toman por segundo en cada canal.
ऑडियो,रूपांतरण,सैंपल रेट,सैंपलिंग दर|सैंपल रेट|माइक्रोफ़ोन कंपन को विद्युत संकेत में बदलता है। रिकॉर्डिंग के दौरान इसे बराबर अंतराल पर मापते हैं। हर चैनल में प्रति सेकंड मापों की संख्या ही सैंपल रेट है।
الصوت,التحويل,معدل أخذ العينات|معدل أخذ العينات|يحوّل الميكروفون الاهتزازات إلى إشارة كهربائية. عند التسجيل نقيسها على فترات منتظمة. المعدّل هو عدد القياسات في الثانية لكل قناة.
音频,转换,采样率|采样率|麦克风把振动转成电信号。录音时，每隔相同的时间测一次信号。采样率就是每个声道每秒测量的次数。`);
 add('attack','attack','tempo',`
ataques,ataque,entradas|Ataque|É o começo de um som, como o toque da baqueta. Os riscos marcam começos prováveis. Quantos você ouve entre duas batidas do pé?
attacks,attack,onsets,onset|Attack|Listen for the start of a sound, like a stick hitting a drum. Each mark is a likely onset. How many can you hear between two taps of your foot?
ataques,ataque,inicios,entradas|Ataque|Es el comienzo de un sonido, como el golpe de una baqueta. Las marcas señalan posibles inicios. ¿Cuántos oyes entre dos golpes del pie?
अटैक,शुरुआत,ध्वनि की शुरुआत,आघात|ध्वनि की शुरुआत|ड्रम पर छड़ी पड़ते ही जो आवाज़ उठती है, वह अटैक है। लकीरें ऐसी शुरुआत का अनुमान हैं। पैर की दो थापों के बीच कितनी सुनाई देती हैं?
بدايات,البدايات,الهجمات,بداية الصوت|بداية الصوت|انتبه إلى لحظة ملامسة العصا للطبل. كل خط يشير إلى بداية محتملة لصوت. كم بداية تسمع بين دقّتين بقدمك؟
起音,起音点,起始点|起音|听听鼓槌刚敲到鼓面的那一瞬间。每条竖线标出一个可能的起音。用脚打拍子，两拍之间能听出几个起音？`);
 add('rhythm','attack','attack',`
ritmo,virada|Ritmo|Bata o pé sem mudar a velocidade. Ouça como os sons e as pausas se encaixam nessa pulsação. Algumas notas caem bem no meio de duas batidas.
rhythm,drum fill|Rhythm|Tap your foot steadily. Listen for the pattern of sounds and rests against that pulse. Some notes land right between two beats.
ritmo,redoble|Ritmo|Marca un pulso constante con el pie. Escucha cómo encajan los sonidos y los silencios. Algunas notas caen justo entre dos pulsos.
लय,ताल|लय|पैर से बराबर थाप दें। ध्यान दें कि आवाज़ें और ख़ामोशी उस थाप में कैसे बैठती हैं। कुछ सुर दो थापों के ठीक बीच में आते हैं।
الإيقاع,إيقاع|الإيقاع|دقّ بقدمك بانتظام. استمع إلى توزّع الأصوات والسكتات حول النبض. بعض النغمات تقع في منتصف المسافة بين نبضتين.
节奏,加花|节奏|用脚匀速打拍子，听声音和停顿如何交错。有些音落在拍子上，有些音恰好落在两拍之间。`);
 add('tempo','beat','confidence',`
bpm,pulso,andamento,batidas,batida,batidas/s|BPM · Batidas por minuto|A 120 BPM, o pé bate duas vezes por segundo, a cada 500 ms. A música pode sugerir mais de um pulso. A estimativa pode cair pela metade ou dobrar.
BPM,pulse,tempo,beats,beat,beats/s|BPM · Beats per minute|At 120 BPM your foot taps twice a second, every 500 ms. Music can suggest more than one pulse. The estimate can land at half or double the tempo.
BPM,pulso,tempo,pulsos,pulsaciones|BPM · Pulsos por minuto|A 120 BPM, el pie marca dos pulsos por segundo, uno cada 500 ms. Puede haber varias formas de seguir el pulso. La estimación puede dar la mitad o el doble.
BPM,थाप,गति,धड़कन|BPM · प्रति मिनट थाप|120 BPM पर हर 500 मिलीसेकंड में एक थाप, यानी एक सेकंड में दो। एक ही धुन का ताल अलग तरह से पकड़ने पर अनुमान आधा या दोगुना हो सकता है।
BPM,النبض,السرعة,نبضة,النبضات|BPM · نبضات في الدقيقة|عند 120 نبضة في الدقيقة تدقّ قدمك مرتين في الثانية، بفاصل 500 ملّي ثانية. قد توحي الموسيقى بأكثر من نبض فيأتي التقدير نصف السرعة أو ضعفها.
BPM,节拍,速度,拍速,拍子|BPM · 每分钟的拍数|120 BPM 时，每 500 毫秒一拍，正好每秒两拍。同一段音乐可以有不同的数拍方式，估算的速度可能减半或加倍。`);
 add('confidence','beat','attack',`
confiança,incerto|Confiança no pulso|O BPM aparece quando a regularidade do padrão passa de 40% na escala do detector. Mesmo com pontuação alta, você pode ouvir outro pulso.
confidence,uncertain|Pulse confidence|BPM appears when the pattern scores above 40% for regularity. Even with a high score, you may tap a different pulse.
confianza,incierto|Confianza en el pulso|Los BPM aparecen cuando la regularidad del patrón supera el 40 % en la escala del detector. Incluso con una puntuación alta, puedes marcar otro pulso.
भरोसा,विश्वास,अनिश्चित|थाप का अनुमान|पैटर्न की नियमितता का स्कोर 40% से ऊपर होने पर BPM दिखता है। स्कोर ऊँचा हो तब भी आपको अलग थाप सुनाई दे सकती है।
الثقة,غير مؤكد|الثقة في النبض|تظهر سرعة النبض عندما تتجاوز درجة انتظام النمط 40٪ على مقياس الكاشف. حتى مع درجة عالية، قد تتبع نبضًا آخر.
置信度,不确定,可信度|节拍可信度|当检测器给出的节奏规律性评分超过 40% 时，才会显示 BPM。即使评分很高，你跟着打的拍子也可能不同。`);
 add('median','median','ms',`
mediana,intervalo,intervalos|Mediana dos intervalos|Ordene as durações entre ataques. Pegue o valor central ou a média dos dois centrais. Aqui dá 300 ms. Uma única pausa longa pesa pouco.
median,interval,intervals,gap|Median interval|Sort the gaps between attacks. Take the middle value or average the middle pair. Here it’s 300 ms. One long pause makes little difference.
mediana,intervalo,intervalos|Mediana de los intervalos|Ordena los tiempos entre ataques. Toma el valor central o la media de los dos centrales. Aquí son 300 ms. Una pausa larga influye poco.
मध्यिका,अंतराल,माध्यिका|अंतराल की माध्यिका|अटैक के बीच के समय छोटे से बड़े क्रम में रखें। बीच का मान लें या बीच के दो मानों का औसत। यहाँ जवाब 300 मिलीसेकंड है।
الوسيط,الفاصل,الفواصل|وسيط الفواصل|رتّب الفواصل بين بدايات الأصوات. خذ القيمة الوسطى أو متوسط القيمتين في الوسط. هنا الوسيط 300 ملّي ثانية، ولا تؤثّر فيه وقفة طويلة واحدة كثيرًا.
中位数,间隔,间距|起音间隔的中位数|把起音间隔从小到大排列，取中间的数。若中间有两个数，就取它们的平均值。图中是 300 毫秒。偶尔一次长停顿影响很小。`);
 add('perSecond','attack','median',`
/s,por segundo|Por segundo|Conte os ataques e divida pelo tempo em segundos. Dez ataques em cinco segundos dão uma média de dois por segundo, mesmo que venham todos juntos.
/s,per second|Per second|Count the attacks and divide by elapsed seconds. Ten attacks in five seconds average two per second, even if they arrive in a burst.
/s,por segundo|Por segundo|Divide el número de ataques entre los segundos transcurridos. Diez ataques en cinco segundos dan dos por segundo de media, incluso si se agrupan al principio.
/s,प्रति सेकंड|प्रति सेकंड|अटैक की गिनती को कुल सेकंड से भाग दें। पाँच सेकंड में दस अटैक का औसत दो प्रति सेकंड है, भले ही सब एक साथ आए हों।
/s,في الثانية|في الثانية|اقسم عدد البدايات على الزمن بالثواني. عشر بدايات في خمس ثوانٍ تعني اثنتين في الثانية في المتوسط، حتى لو توالت كلها في لحظة قصيرة.
/s,每秒|每秒|用起音次数除以经过的秒数。五秒内出现十次起音，平均每秒两次，即使它们都挤在开头。`);
 add('ms','time','tempo',`
ms,milissegundos|ms · Milissegundos|Mil milissegundos formam um segundo. Divida esse segundo em quatro partes iguais e cada parte dura 250 ms.
ms,milliseconds|ms · Milliseconds|A thousand milliseconds make one second. Split a second into four equal parts and each one lasts 250 ms.
ms,milisegundos|ms · Milisegundos|Mil milisegundos forman un segundo. Divide ese segundo en cuatro partes iguales y cada una dura 250 ms.
ms,मिलीसेकंड|ms · मिलीसेकंड|एक सेकंड में हज़ार मिलीसेकंड होते हैं। सेकंड को चार बराबर हिस्सों में बाँटें तो हर हिस्सा 250 मिलीसेकंड का होगा।
ms,ملّي ثانية,مللي ثانية|ms · ملّي ثانية|في الثانية ألف ملّي ثانية. قسّم الثانية إلى أربعة أجزاء متساوية، فتكون مدة كل جزء 250 ملّي ثانية.
ms,毫秒|ms · 毫秒|一秒等于一千毫秒。把一秒平分成四份，每份就是 250 毫秒。`);
 add('seconds','time','ms',`
s,1/10 s,segundo,segundos|Segundos|Uma divisão de 1/10 s vale 100 ms. Nos gráficos, −5 s marca o que você ouviu cinco segundos atrás.
s,1/10 s,second,seconds|Seconds|One division of 1/10 s lasts 100 ms. On the charts, −5 s marks what you heard five seconds ago.
s,1/10 s,segundo,segundos|Segundos|Una división de 1/10 s dura 100 ms. En los gráficos, −5 s señala lo que oíste hace cinco segundos.
s,1/10 s,सेकंड|सेकंड|एक सेकंड का दसवाँ हिस्सा 100 मिलीसेकंड है। ग्राफ़ पर −5 s उस आवाज़ की जगह है जो पाँच सेकंड पहले सुनाई दी थी।
s,1/10 s,ثانية,ثوانٍ|الثواني|عُشر الثانية يساوي 100 ملّي ثانية. تشير علامة ⁦−5 s⁩ في الرسم إلى ما سمعته قبل خمس ثوانٍ.
s,1/10 s,秒|秒|十分之一秒就是 100 毫秒。图中的 −5 s 标记的是五秒前你听到的声音。`);
 add('hz','hz','octaves',`
hz,frequência,frequências,vibração,vibrações|Hz · Hertz|Uma onda de 440 Hz se repete 440 vezes por segundo. Compare o mesmo tempo nos três desenhos. Mais voltas fazem o tom soar mais agudo.
Hz,frequency,frequencies,vibration|Hz · Hertz|A 440 Hz wave repeats 440 times per second. Each sketch spans the same time. More cycles give a higher tone.
Hz,frecuencia,frecuencias,vibración|Hz · Hercios|Una onda de 440 Hz se repite 440 veces por segundo. Los tres dibujos duran lo mismo. Más ciclos dan un tono más agudo.
Hz,हर्ट्ज़,आवृत्ति,कंपन|Hz · हर्ट्ज़|440 Hz की तरंग एक सेकंड में 440 बार दोहराती है। तीनों चित्रों में समय बराबर है। जितने ज़्यादा चक्र, उतना ऊँचा सुर।
Hz,هرتز,التردّد,التردد,الترددات|Hz · هرتز|تتكرر موجة بتردد 440 هرتز 440 مرة في الثانية. تمثّل الرسوم الثلاثة المدة نفسها. كلما زادت الدورات ارتفعت حدّة النغمة.
Hz,频率,赫兹,振动|Hz · 赫兹|440 Hz 表示波形每秒重复 440 次。三幅图的时间长度相同，周期数越多，音调越高。`);
 add('octaves','scales','threeA',`
oitavas,oitava,logarítmica|Por que usar oitavas?|Dobre a frequência e a nota sobe uma oitava. Na escala logarítmica, cada dobra ocupa o mesmo espaço. Compare os dois saltos na régua de cima.
octaves,octave,logarithmic,log|Why octaves?|Double the frequency and a note rises one octave. On a logarithmic scale each doubling takes the same space. Compare the two jumps on the top ruler.
octavas,octava,logarítmica|¿Por qué usar octavas?|Al duplicar la frecuencia, la nota sube una octava. En una escala logarítmica cada salto de octava ocupa lo mismo. Compara los dos saltos de arriba.
सप्तक,लघुगणकीय|सप्तक क्यों?|आवृत्ति दोगुनी करने पर सुर एक सप्तक ऊपर जाता है। ऊपर वाले पैमाने पर हर बार आवृत्ति दोगुनी करने पर बराबर दूरी तय होती है।
أوكتاف,الأوكتاف,أوكتافات,لوغاريتمي|لماذا الأوكتاف؟|عند مضاعفة التردد ترتفع النغمة أوكتافًا. على المقياس اللوغاريتمي تشغل كل مضاعفة المسافة نفسها. قارن القفزتين في السطر العلوي.
八度,对数,对数刻度|为什么用八度？|频率翻倍，音高就升一个八度。对数刻度上，每次翻倍都跨过相同的距离。比较上面两段的长度。`);
 add('linear','scales','octaves',`
linear|Escala linear|Cada hertz ocupa o mesmo espaço. Veja a régua de baixo. De 220 a 440 Hz a distância é o dobro da que vai de 110 a 220 Hz.
linear|Linear scale|Every hertz gets the same space. On the bottom ruler, 220 to 440 Hz covers twice the distance of 110 to 220 Hz.
lineal|Escala lineal|Cada hercio ocupa el mismo espacio. En la regla inferior, de 220 a 440 Hz hay el doble de distancia que de 110 a 220 Hz.
रैखिक,लीनियर|रैखिक पैमाना|हर हर्ट्ज़ को बराबर जगह मिलती है। नीचे के पैमाने पर 220 से 440 Hz की दूरी 110 से 220 Hz की दूरी की दोगुनी है।
خطي,خطّي|المقياس الخطّي|لكل هرتز المسافة نفسها. في السطر السفلي تمتد المسافة من 220 إلى 440 هرتز ضعف المسافة من 110 إلى 220 هرتز.
线性,线性刻度|线性刻度|每一赫兹占的距离相同。看下方的尺子，从 220 到 440 Hz 的距离是从 110 到 220 Hz 的两倍。`);
 add('threeA','scales','linear',`
três lás,lás,régua|Três Lás|Os três pontos marcam Lás de 110, 220 e 440 Hz. Toque na régua. O Lá do meio muda de lugar, mas a distância musical continua sendo uma oitava de cada lado.
three As,three A’s,ruler|Three A notes|The dots mark A at 110, 220 and 440 Hz. Tap the ruler. The middle A moves, yet it stays one octave from each neighbour.
tres la,tres las,regla|Tres notas La|Los puntos marcan tres La de 110, 220 y 440 Hz. Toca la regla. El La central se desplaza, pero sigue a una octava de cada vecino.
तीन A,पैमाना|एक ही सुर के तीन रूप|तीनों बिंदु 110, 220 और 440 Hz के A हैं। पैमाना छुएँ। बीच वाला A खिसकता है, फिर भी दोनों तरफ़ एक सप्तक का अंतर रहता है।
ثلاث نغمات,المسطرة|ثلاث نغمات A|تشير النقاط إلى نغمة A عند 110 و220 و440 هرتز. المس المسطرة. تتحرك النقطة الوسطى وتبقى على بُعد أوكتاف من كل جارة.
三个 A,三个A,标尺|三个 A 音|三个点分别是 110、220 和 440 Hz 的 A 音。点按标尺，中间的 A 会移动，但它和左右两个音仍各相差一个八度。`);
 add('spectrum','spectrum','fft',`
espectro,espectral,espectrais,faixa de frequências|Espectro|Do grave ao agudo, cada elevação reúne uma faixa de frequências. No relevo, siga um pico para o fundo para ver como ele era antes.
spectrum,spectral,frequency band|Spectrum|From low to high, each ridge covers a band of frequencies. Trace a peak into the distance to see what it looked like earlier.
espectro,espectral,banda de frecuencias|Espectro|De graves a agudos, cada elevación reúne una banda de frecuencias. Sigue un pico hacia el fondo para ver cómo era antes.
स्पेक्ट्रम,आवृत्ति पट्टी|स्पेक्ट्रम|नीचे से ऊँचे सुरों तक हर उभार आवृत्तियों का एक हिस्सा दिखाता है। किसी चोटी को दूर तक देखें कि कुछ देर पहले वह कैसी थी।
الطيف,طيف,نطاق الترددات|الطيف|من الغليظ إلى الحادّ، يمثّل كل نتوء نطاقًا من الترددات. تتبّع قمة نحو الخلف لترى كيف كانت من قبل.
频谱,频段|频谱|从低频到高频，每个隆起都代表一段频率。沿着一个峰往远处看，就能看到它刚才的样子。`);
 add('bass','bass','kick',`
graves,grave|Graves|De 32 a 250 Hz, procure o peso do bumbo.
bass,lows,low end|Bass|Listen for the weight of a kick drum between 32 and 250 Hz.
graves,grave|Graves|Entre 32 y 250 Hz, busca el peso del bombo.
बास,बेस,मंद्र,निचले सुर|बास|32 से 250 Hz के बीच बड़े ड्रम की धमक सुनें।
الجهير,المنخفضات,المنخفضة,الغليظة|الترددات المنخفضة|ابحث عن وقع الطبل الكبير بين 32 و250 هرتز.
低频,低音,低频段|低频|在 32 到 250 Hz 之间寻找底鼓的厚重感。`);
 add('mid','mid','voice',`
médios,médio|Médios|Entre 250 e 2.048 Hz, vozes e instrumentos dividem espaço. Ao isolar essa região, quais sons ainda são fáceis de reconhecer?
mids,midrange,mid-range|Midrange|Voices and instruments share the space between 250 and 2,048 Hz. When you isolate this range, which sounds can you still recognise?
medios,medio|Medios|Entre 250 y 2048 Hz, voces e instrumentos comparten espacio. Si aíslas esta zona, ¿qué sonidos sigues reconociendo?
मध्य,मध्यम,मिड्स|मध्य आवृत्तियाँ|250 से 2,048 Hz के बीच आवाज़ और साज़ साथ सुनाई देते हैं। सिर्फ़ यह हिस्सा सुनकर आप क्या पहचान पाते हैं?
المتوسطة,الوسطى|الترددات الوسطى|تتقاسم الأصوات البشرية والآلات النطاق بين 250 و2048 هرتز. عند عزله، أيّ الأصوات ما زلت تميّزها؟
中频,中音,中频段|中频|人声和乐器常常在 250 到 2,048 Hz 之间重叠。只听这段频率，你还能认出哪些声音？`);
 add('treble','treble','brightness',`
agudos,agudo|Agudos|De 2.048 a 16.384 Hz, ouça o chiado de um prato. Mesmo com pouca energia, detalhes assim podem dar nitidez ao som.
treble,highs,high end|Treble|Listen for the hiss of a cymbal between 2,048 and 16,384 Hz. Even with little energy these details can add definition.
agudos,agudo|Agudos|Entre 2048 y 16 384 Hz, busca el siseo de un platillo. Incluso con poca energía, estos detalles pueden dar nitidez al sonido.
ऊँचे सुर,ट्रेबल,तार सप्तक|ऊँची आवृत्तियाँ|2,048 से 16,384 Hz के बीच झाँझ की झनकार सुनें। कम ऊर्जा में भी ऐसे बारीक स्वर आवाज़ को साफ़ बना सकते हैं।
الحادّة,الحادة,العالية,المرتفعة|الترددات العالية|استمع إلى أزيز الصنج بين 2048 و16384 هرتز. حتى مع طاقة قليلة، قد تضيف هذه التفاصيل وضوحًا للصوت.
高频,高音,高频段|高频|在 2,048 到 16,384 Hz 之间听听镲片的沙沙声。这些细节的能量即使很小，也可能让声音更清晰。`);
 add('brightness','air','centroid',`
brilho,brilhante|Brilho|Pratos e sons de “s” podem deixar rastros de 5.500 a 12.200 Hz. Essa faixa dá pistas sobre o brilho que você ouve. A sensação também depende do resto do som.
brightness,bright,air|Brightness|Cymbals and “s” sounds can leave trails from 5,500 to 12,200 Hz. This band is one clue to brightness. What you hear depends on the rest of the sound too.
brillo,brillante|Brillo|Los platillos y las eses pueden dejar huella entre 5500 y 12 200 Hz. Esta banda da pistas sobre el brillo. La sensación también depende del resto del sonido.
चमक,चमकीली|चमक|झाँझ और “स” की आवाज़ 5,500 से 12,200 Hz के बीच निशान छोड़ सकती हैं। यह हिस्सा चमक का एक संकेत है। बाकी ध्वनि भी उसका असर बदलती है।
البريق,اللمعان,السطوع|بريق الصوت|قد يترك الصنج وحرف السين أثرًا بين 5500 و12200 هرتز. هذا النطاق مؤشر على البريق. ويتأثر إحساسك به أيضًا ببقية الصوت.
明亮度,亮度,明亮|明亮度|镲片声和「丝」的气声可能在 5,500 到 12,200 Hz 留下痕迹。这个频段只提供一条线索，听起来有多亮也取决于其他频段。`);
 add('kick','kick','band',`
bumbo|Bumbo|O tambor grande pode marcar a batida de 48 a 112 Hz. O baixo também ocupa essa faixa. Ouça se o som pulsa ou se sustenta.
kick,kick drum,bass drum|Kick drum|A big drum can drive the beat between 48 and 112 Hz. A bass line can live here too. Does the sound pulse or hold steady?
bombo|Bombo|El tambor grande puede marcar el pulso entre 48 y 112 Hz. El bajo también ocupa esa zona. ¿El sonido da golpes o se mantiene?
किक,किक ड्रम,बड़ा ड्रम|किक ड्रम|बड़े ड्रम की थाप 48 से 112 Hz के बीच मिल सकती है। बास भी यहाँ आता है। आवाज़ थाप की तरह आती है या बनी रहती है?
الطبل الكبير,الطبل,طبلة|الطبل الكبير|قد تسمع وقع الطبل الكبير بين 48 و112 هرتز. وقد يظهر الباص هنا أيضًا. هل تسمع ضربات متفرقة أم صوتًا ممتدًا؟
底鼓,大鼓|底鼓|底鼓可能在 48 到 112 Hz 打出节拍，贝斯也常出现在这里。听到的是一下一下的鼓点，还是持续的音？`);
 add('snare','snare','attack',`
caixa|Caixa|Ouça a pancada de 144 a 320 Hz. O estalo da esteira da caixa pode aparecer bem mais acima. Outros instrumentos também ocupam essa faixa.
snare,snare drum|Snare drum|Listen for the body of the hit at 144 to 320 Hz. The rattle of the snare wires can be much higher. Other instruments share this band.
caja,redoblante|Caja|Escucha el cuerpo del golpe entre 144 y 320 Hz. El chasquido de los bordones puede aparecer mucho más arriba. Otros instrumentos comparten esta banda.
स्नेयर,स्नेयर ड्रम|स्नेयर ड्रम|144 से 320 Hz के बीच चोट की धमक सुनें। तारों की झनझनाहट काफ़ी ऊपर हो सकती है। दूसरे साज़ भी इस हिस्से में आते हैं।
السنير,الطبل الصغير|الطبل الصغير|استمع إلى وقع الضربة بين 144 و320 هرتز. قد تسمع خشخشة الأسلاك في ترددات أعلى بكثير. وتشارك آلات أخرى هذا النطاق.
军鼓,小军鼓|军鼓|在 144 到 320 Hz 听鼓声的厚度。响弦的沙响可能出现在高得多的频率，其他乐器也会占用这个频段。`);
 add('voice','voice','band',`
voz,vozes,presença|Presença da voz|Entre 1.000 e 4.100 Hz há pistas para entender as palavras. Guitarras também ocupam esse espaço. A luz sozinha não confirma que alguém cantou.
voice,voices,vocals,vocal,presence|Vocal presence|The band from 1,000 to 4,100 Hz carries clues that help you make out words. Guitars share this space. A glow here can’t tell you whether anyone sang.
voz,voces,presencia|Presencia de la voz|Entre 1000 y 4100 Hz hay pistas para entender las palabras. Las guitarras también ocupan ese espacio. Que se ilumine no confirma que alguien haya cantado.
आवाज़,आवाज़ें,गायन,वोकल|आवाज़ की स्पष्टता|1,000 से 4,100 Hz के बीच शब्द पहचानने में मदद मिलती है। गिटार भी यहाँ सुनाई देता है। रोशनी से तय नहीं होता कि कोई गा रहा है।
الغناء,الصوت البشري,الحضور|وضوح الكلمات|بين 1000 و4100 هرتز تفاصيل تساعدك على فهم الكلمات. يشغل الغيتار هذا النطاق أيضًا. إضاءته وحدها لا تثبت وجود غناء.
人声,歌声,存在感|人声的清晰度|1,000 到 4,100 Hz 之间的细节有助于听清歌词。吉他也常占用这个频段，所以这里亮起并不能证明有人在唱歌。`);
 add('harmonics','partials','octaves',`
harmônicos,harmônico,timbre,fundamental|Harmônicos|Uma corda pode vibrar a 440, 880 e 1.320 Hz ao mesmo tempo. Esses múltiplos moldam o timbre. O terceiro cai perto de Mi, mesmo tocando Lá.
harmonics,harmonic,timbre,fundamental,overtones|Harmonics|A string can vibrate at 440, 880 and 1,320 Hz at once. These multiples shape its tone colour. Play A and the third harmonic lands near E.
armónicos,armónico,timbre,fundamental|Armónicos|Una cuerda puede vibrar a 440, 880 y 1320 Hz a la vez. Estos múltiplos dan forma al timbre. Al tocar La, el tercer armónico cae cerca de Mi.
हार्मोनिक्स,हार्मोनिक,मूल आवृत्ति|हार्मोनिक|एक तार एक साथ 440, 880 और 1,320 Hz पर कंपन कर सकता है। ये गुणज आवाज़ का रंग बदलते हैं। A बजाएँ तो तीसरा हार्मोनिक E के पास आता है।
التوافقيات,التوافقية,الجرس|التوافقيات|قد يهتز وتر واحد عند 440 و880 و1320 هرتز معًا. تشكّل هذه المضاعفات جرس الصوت. عندما تعزف A يقع التوافقي الثالث قرب E.
谐波,泛音,音色,基频|谐波|一根弦能同时以 440、880 和 1,320 Hz 振动。这些整数倍频率成分塑造了音色。弹 A 音时，第三谐波接近 E 音。`);
 add('band','filter','spectrum',`
filtro,filtros,filtrar,isolar,banda|Como isolar uma faixa?|Escolha uma região no espectro e use o botão para ouvi-la. O filtro reduz aos poucos o som fora das bordas. Acione de novo para comparar com o original.
filter,filters,isolate,band|How do I isolate a band?|Pick a region in the spectrum and use the button to hear it. The filter fades out gradually at the edges. Press again to compare with the original.
filtro,filtros,filtrar,aislar,banda|¿Cómo aislar una banda?|Elige una zona del espectro y usa el botón para escucharla. El filtro atenúa el sonido poco a poco en los bordes. Pulsa de nuevo para comparar.
फ़िल्टर,अलग करें,बैंड|एक हिस्सा कैसे सुनें?|स्पेक्ट्रम पर हिस्सा चुनकर बटन दबाएँ। किनारों के बाहर फ़िल्टर आवाज़ को धीरे-धीरे घटाता है। तुलना के लिए फिर दबाएँ।
المرشح,مرشح,عزل,النطاق|كيف أعزل نطاقًا؟|اختر منطقة من الطيف واضغط الزر لسماعها. يخفّض المرشّح الصوت تدريجيًا خارج الحدّين. اضغط مرة أخرى للمقارنة.
滤波,滤波器,隔离,单听|怎样单听一个频段？|在频谱上选一段，按下按钮试听。滤波器会逐渐减弱两侧的声音，边界附近仍能听到一些。再按一次进行比较。`);
 add('balance','stereo','stereo',`
balanço,posição lateral|De que lado?|Se um som chega mais forte ou mais cedo a um ouvido, ele pode parecer vir daquele lado. Compare os dois canais com fones.
balance,position,pan|Which side?|A sound that reaches one ear louder or earlier can seem to come from that side. Compare the channels on headphones.
balance,posición lateral,panorama|¿De qué lado?|Si el sonido llega más fuerte o antes a un oído, puede parecer que viene de ese lado. Compara los canales con auriculares.
संतुलन,दिशा|किस ओर से?|अगर एक कान तक ध्वनि पहले या तेज़ पहुँचे तो वह उसी ओर से आती लग सकती है। हेडफ़ोन लगाकर दोनों चैनल सुनें।
التوازن,الاتجاه|من أيّ جهة؟|إذا وصل الصوت إلى أذن قبل الأخرى أو بشدة أكبر، فقد يبدو آتيًا من تلك الجهة. قارن القناتين بسماعات الرأس.
平衡,声像,方位|从哪边传来？|如果声音更早或更响地到达一只耳朵，你可能会觉得它来自那一侧。戴上耳机比较两个声道。`);
 add('stereo','stereo','side',`
estéreo,canais,canal,ch,lados|Estéreo · Dois canais|Há um sinal para cada lado. Pequenas diferenças ajudam a localizar sons. Compare E e D. No centro do gráfico, ouça a diferença entre os canais.
stereo,channels,channel,ch|Stereo · Two channels|Each side gets its own signal. Small differences help you locate sounds. Compare L and R. Listen to the difference in the middle of the chart.
estéreo,canales,canal,ch,lados|Estéreo · Dos canales|Cada lado tiene su señal. Pequeñas diferencias permiten localizar sonidos. Compara L y R. Escucha la diferencia en el centro del gráfico.
स्टीरियो,चैनल,ch|स्टीरियो · दो चैनल|दोनों तरफ़ अलग संकेत मिलते हैं। उनके छोटे फ़र्क से दिशा का पता चलता है। L और R की तुलना करें, फिर ग्राफ़ के बीच में उनका अंतर सुनें।
ستيريو,الستيريو,القناتين,قناة,ch|ستيريو · قناتان|لكل جانب إشارة خاصة به. تساعد الفروق الصغيرة على تحديد موقع الصوت. قارن L وR ثم استمع إلى الفرق في وسط الرسم.
立体声,声道,ch|立体声 · 两个声道|左右声道各有一路信号。细微的差别能帮你判断声音的位置。比较 L 和 R，再听图表中央的差分信号。`);
 add('wave','hz','fft',`
onda,ondas|Onda sonora|O som varia a pressão do ar. Quando ondas se encontram, suas variações de pressão podem se somar.
wave,waves|Sound wave|Sound varies the pressure of the air. When waves meet, their pressure changes can add together.
onda,ondas|Onda sonora|El sonido varía la presión del aire. Cuando las ondas se encuentran, sus cambios de presión pueden sumarse.
तरंग,तरंगें|ध्वनि तरंग|ध्वनि हवा का दबाव बदलती है। तरंगें मिलने पर दबाव में उनके बदलाव जुड़ सकते हैं।
موجة,موجات|موجة صوتية|يغيّر الصوت ضغط الهواء. عندما تلتقي الموجات، يمكن أن تتجمع تغيرات الضغط.
声波,波|声波|声音使空气压力发生变化。波相遇时，压力变化可以叠加。`);
 add('shader','spectrum','fft',`
shader|Shader|É um programa que roda na GPU. Aqui, usa a energia para definir a altura e o tempo para posicionar as linhas em profundidade.
shader|Shader|A program that runs on the GPU. Here it uses energy for height and time to position lines in depth.
shader|Shader|Es un programa que se ejecuta en la GPU. Aquí usa la energía para definir la altura y el tiempo para situar las líneas en profundidad.
शेडर|शेडर|यह GPU पर चलने वाला प्रोग्राम है। यहाँ ऊर्जा से ऊँचाई और समय से रेखाओं की गहराई तय होती है।
مظلّل|المظلّل|برنامج يعمل على وحدة معالجة الرسوم. يستخدم الطاقة لتحديد الارتفاع والزمن لوضع الخطوط في العمق.
着色器|着色器|这是在 GPU 上运行的程序。这里用能量决定高度，用时间确定线条的纵深位置。`);
 add('spectrogram','spectrum','attack',`
espectrograma|Espectrograma|O tempo avança para a direita. Graves ficam embaixo e agudos em cima. Cores mais claras indicam mais energia.
spectrogram|Spectrogram|Time moves right. Low frequencies are below and high frequencies above. Brighter colors mean more energy.
espectrograma|Espectrograma|El tiempo avanza hacia la derecha. Los graves están abajo y los agudos arriba. Los colores más claros indican más energía.
स्पेक्ट्रोग्राम|स्पेक्ट्रोग्राम|समय दाईं ओर बढ़ता है। धीमी आवृत्तियाँ नीचे और ऊँची आवृत्तियाँ ऊपर हैं। हल्का रंग अधिक ऊर्जा दर्शाता है।
مخطط الطيف|مخطط الطيف|يتقدم الزمن إلى اليمين. الترددات المنخفضة أسفل والمرتفعة أعلى. اللون الأفتح يعني طاقة أكبر.
声谱图,频谱图|声谱图|时间向右推进。低频在下，高频在上。颜色越亮，能量越大。`);
 add('trend','beat','tempo',`
tendência|Tendência|Compara o BPM recente com o histórico para estimar se o ritmo acelera ou desacelera. Volume é outra medida. Sem dados suficientes, a tendência fica incerta.
trend|Trend|Compares recent BPM with its history to estimate whether the tempo is rising or falling. Volume is a separate measure. Without enough data, the trend is uncertain.
tendencia|Tendencia|Compara el BPM reciente con el historial para estimar si el tempo sube o baja. El volumen es otra medida. Sin datos suficientes, la tendencia es incierta.
रुझान|रुझान|हाल के BPM की पुराने आँकड़ों से तुलना करके पता चलता है कि गति बढ़ रही है या घट रही है। आवाज़ की तेज़ी अलग माप है। पर्याप्त आँकड़े न हों तो रुझान अनिश्चित रहता है।
اتجاه|الاتجاه|يقارن BPM الأخير بالسجل لتقدير ما إذا كانت السرعة ترتفع أو تنخفض. مستوى الصوت مقياس منفصل. عند نقص البيانات يبقى الاتجاه غير مؤكد.
趋势|速度趋势|将近期 BPM 与历史数据比较，估计节奏在加快还是放慢。音量是另一项指标。数据不足时，趋势不确定。`);
 add('fft','fft','spectrum',`
fft,hann,janela de hann|FFT · Transformada rápida de Fourier|A FFT mede quanto de cada frequência existe em um trecho de som. Uma onda complexa pode ser a soma de várias ondas simples.
FFT,Hann,Hann window|FFT · Fast Fourier transform|The FFT measures how much of each frequency is present in a short sound. Several simple waves can add up to one complex wave.
FFT,Hann,ventana de Hann|FFT · Transformada rápida de Fourier|La FFT mide cuánto aporta cada frecuencia a un fragmento de sonido. Varias ondas simples pueden formar una onda compleja.
FFT,Hann,हैन|FFT · तेज़ फ़ूरिये रूपांतरण|FFT बताता है कि ध्वनि के एक छोटे हिस्से में हर आवृत्ति का कितना योगदान है। कई सरल तरंगें मिलकर एक जटिल तरंग बना सकती हैं।
FFT,Hann,نافذة هان|FFT · تحويل فورييه السريع|يقيس التحويل مقدار كل تردد في مقطع صوتي قصير. يمكن لعدة موجات بسيطة أن تكوّن موجة معقدة.
FFT,Hann,汉宁窗|FFT · 快速傅里叶变换|FFT 衡量一小段声音中各个频率的强度。多个简单的波可以叠加成一个复杂的波。`);
 add('sum','mono','cancel',`
Σ|Σ · Soma em mono|Somamos os canais antes de medir a potência e dividimos a soma por dois. Se as ondas forem opostas, Σ pode sumir mesmo com E e D fortes.
Σ|Σ · Mono sum|Add the two signals and halve the sum before measuring power. With opposite waves, Σ can vanish even when L and R are strong.
Σ|Σ · Suma en mono|Sumamos los canales y dividimos entre dos antes de medir la potencia. Con ondas opuestas, Σ puede desaparecer aunque L y R sean fuertes.
Σ|Σ · मोनो योग|शक्ति मापने से पहले दोनों संकेत जोड़कर आधा करते हैं। विपरीत तरंगों में L और R तेज़ हों, तब भी Σ शून्य हो सकता है।
Σ|Σ · مجموع أحادي|نجمع الإشارتين ونقسم المجموع على اثنين قبل قياس القدرة. مع موجتين متعاكستين قد يختفي Σ حتى لو كانت L وR قويّتين.
Σ|Σ · 单声道求和|先把左右信号相加再除以二，然后计算功率。如果波形相反，即使 L 和 R 都很强，Σ 也可能消失。`);
 add('mono','mono','sum',`
mono,m,soma mono,retenção|Mono · Um sinal|Os dois lados tocam a média dos canais. Sinais iguais permanecem. Ondas opostas podem se cancelar. A porcentagem indica quanta potência fica.
mono,mono sum,retention|Mono · One signal|Both sides play the average of the channels. Identical signals survive. Opposite waves can cancel. The percentage tells you how much power remains.
mono,suma mono,retención|Mono · Una señal|Los dos lados reproducen la media de los canales. Señales iguales se conservan. Ondas opuestas pueden anularse. El porcentaje indica cuánta potencia queda.
मोनो,मोनो योग|मोनो · एक संकेत|दोनों ओर चैनलों का औसत बजता है। समान संकेत बने रहते हैं। उलटी तरंगें एक-दूसरे को काट सकती हैं। प्रतिशत बची हुई शक्ति दिखाता है।
أحادي,أحادي الصوت,مونو|أحادي · إشارة واحدة|يشغّل الجانبان متوسط القناتين. تبقى الإشارات المتطابقة وقد تلغي الموجات المتعاكسة بعضها. تبيّن النسبة مقدار القدرة المتبقية.
单声道,单声道求和|单声道 · 一路信号|两侧都播放左右声道的平均值。相同的信号会保留，相反的波形可能相互抵消。百分比表示保留的功率占比。`);
 add('side','side','mono',`
diferença,Diff,diferenças,perda|Diferença entre canais|Subtraia D de E e divida por dois. Sons iguais somem. O amarelo mostra a parcela da potência estéreo que some ao fazer a média em mono.
difference,Diff,differences,loss,side|Channel difference|Subtract R from L and halve the result. Identical sounds vanish. Yellow marks the share of stereo power lost when the channels are averaged to mono.
diferencia,Diff,diferencias,pérdida|Diferencia entre canales|Resta R de L y divide entre dos. Los sonidos iguales desaparecen. El amarillo muestra la parte de la potencia que se pierde al pasar a mono.
अंतर,Diff,फ़र्क,अंतर संकेत|चैनलों का अंतर|L में से R घटाकर आधा करें। समान ध्वनियाँ गायब हो जाती हैं। पीला रंग मोनो बनाने पर खोई हुई शक्ति का हिस्सा दिखाता है।
الفرق,Diff,فرق,الفقد|الفرق بين القناتين|اطرح R من L واقسم الناتج على اثنين. تختفي الأصوات المتطابقة. يبيّن اللون الأصفر نسبة القدرة التي تضيع عند المزج الأحادي.
差值,Diff,差异,差分,损失|声道之差|从 L 减去 R，再除以二。相同的声音就会消失。黄色部分表示左右声道取平均后损失的立体声功率占比。`);
 add('mean','mono','mono',`
média|Média|Some os valores e divida pela quantidade. Para ouvir a média dos canais, somamos os dois valores de cada instante e dividimos por dois.
average,mean|Average|Add the values and divide by how many there are. To hear the channel average, add the two signals at each instant and divide by two.
media,promedio|Media|Suma los valores y divide entre la cantidad de datos. Para escuchar la media de dos canales se suman las dos señales en cada instante y se divide entre dos.
औसत|औसत|सभी मान जोड़ें और उनकी गिनती से भाग दें। दोनों चैनलों का औसत सुनने के लिए हर पल के दो मान जोड़कर आधा करते हैं।
المتوسط,متوسط|المتوسط|اجمع القيم واقسم المجموع على عددها. لسماع متوسط القناتين نجمع قيمتي الإشارتين في كل لحظة ثم نقسم على اثنين.
平均值,平均|平均值|把所有数值相加再除以个数。要听两个声道的平均值，就在每一刻把两路信号相加，再除以二。`);
 add('correlation','correlation','phase',`
correlação,coincidência,inversão,movimento em comum|Correlação|Perto de +1, as ondas se acompanham. Perto de −1, vão em sentidos opostos. Perto de zero, quase não se acompanham. A medida exige sinal nos dois canais.
correlation,inversion,moving together|Correlation|Near +1 the waves move together. Near −1 they move in opposite directions. Near zero there’s little agreement at the same instant. Both channels need a signal.
correlación,coincidencia,inversión,movimiento en común|Correlación|Cerca de +1 las ondas van juntas. Cerca de −1 van en sentidos opuestos. Cerca de cero, apenas coinciden en cada instante. Hace falta señal en ambos canales.
सहसंबंध,संबंध,एक जैसी चाल|सहसंबंध|+1 के पास तरंगें साथ चलती हैं। −1 के पास विपरीत दिशा में। शून्य के पास उसी पल के मानों में बहुत कम मेल है। दोनों चैनलों में संकेत चाहिए।
الارتباط,ارتباط,والارتباط,حركة مشتركة|الارتباط|قرب ⁦+1⁩ تتحرك الموجتان معًا، وقرب ⁦−1⁩ تتعاكسان. قرب الصفر لا تكاد تتوافقان في اللحظة نفسها. يلزم وجود إشارة في القناتين.
相关性,相关系数,相关度,波形同向变化|相关性|接近 +1 时两路波形同步起伏，接近 −1 时方向相反。接近零时，两路在同一时刻的起伏很少一致。两路都要有信号才能计算。
`);
 add('phase','phase','cancel',`
fase,defasagem|Fase|Onde a onda está no ciclo? Atrase um de dois tons puros iguais em meio ciclo. Os vales de um se alinham com os picos do outro.
phase,phase shift|Phase|Where is the wave in its cycle? Delay one of two identical pure tones by half a cycle. Its dips line up with the other’s peaks.
fase,desfase|Fase|¿En qué punto del ciclo está la onda? Retrasa medio ciclo uno de dos tonos puros iguales. Sus valles coincidirán con las crestas del otro.
फ़ेज़,फेज़,चरण|फ़ेज़|तरंग अपने चक्र में कहाँ है? दो एक जैसी साइन तरंगों में एक को आधा चक्र देर से चलाएँ। उसकी घाटियाँ दूसरी की चोटियों से मिलेंगी।
الطور,فرق الطور|الطور|أين وصلت الموجة في دورتها؟ أخّر إحدى موجتين جيبيّتين متطابقتين نصف دورة. تقابل قيعان الأولى قمم الثانية.
相位,相位差|相位|波形走到了一个周期的哪个位置？两个相同的纯音，如果把其中一个延迟半个周期，它的波谷就会对上另一个的波峰。
`);
 add('rms','rms','crest',`
rms,intensidade,nível rms,nível,níveis|RMS · Força do sinal|Elevamos as amostras ao quadrado, tiramos a média e depois a raiz. Assim, as partes positivas e negativas contam. O volume percebido também depende da frequência.
RMS,level,levels,RMS level,intensity|RMS · Signal level|Square each sample, take the mean, then the square root. That way positive and negative parts both count. Loudness also depends on frequency.
RMS,intensidad,nivel RMS,nivel,niveles|RMS · Nivel de señal|Elevamos las muestras al cuadrado y calculamos la raíz de su media. Así cuentan ambas mitades de la onda. El volumen percibido también depende de la frecuencia.
RMS,स्तर,तीव्रता|RMS · संकेत का स्तर|हर सैंपल का वर्ग लें, फिर उनके औसत का वर्गमूल। इससे तरंग के दोनों हिस्से गिने जाते हैं। सुनाई देने वाला तेज़पन आवृत्ति पर भी निर्भर है।
RMS,الشدة,المستوى,مستوى|RMS · مستوى الإشارة|نربّع قيم العيّنات ثم نأخذ الجذر التربيعي لمتوسطها. بذلك تدخل القيم الموجبة والسالبة في الحساب. ويتأثر علوّ الصوت بالتردد أيضًا.
RMS,强度,电平,均方根|RMS · 均方根|把每个采样值平方，求平均，再开平方。这样正负部分都能计入。听起来有多响还取决于频率。`);
 add('power','rms','rms',`
energia,potência,amplitude,volume|Energia e potência|O valor da onda em cada instante é sua amplitude. O quadrado desse valor, acumulado no tempo, dá a energia do sinal. Por unidade de tempo, temos a potência média.
energy,power,amplitude,volume|Energy and power|Amplitude is the wave’s value at each instant. Accumulate its square over time to get signal energy. Divide by duration for average power.
energía,potencia,amplitud,volumen|Energía y potencia|La amplitud es el valor de la onda en cada instante. Su cuadrado acumulado en el tiempo da la energía de la señal. Al dividir por la duración se obtiene la potencia media.
ऊर्जा,शक्ति,आयाम,वॉल्यूम|ऊर्जा और शक्ति|हर पल तरंग का मान उसका आयाम है। समय के साथ उसके वर्ग को जोड़ने से संकेत की ऊर्जा मिलती है। अवधि से भाग देने पर औसत शक्ति मिलती है।
الطاقة,القدرة,السعة|الطاقة والقدرة|السعة هي قيمة الموجة في كل لحظة. بتجميع مربّعها عبر الزمن نحصل على طاقة الإشارة. وبقسمة الطاقة على المدة نحصل على متوسط القدرة.
能量,功率,振幅,音量|能量与功率|波形在某一刻的数值是瞬时振幅。把振幅的平方随时间累积，就得到信号能量。再除以时长，就得到平均功率。`);
 add('peak','peak','dbfs',`
pico,picos,teto digital|Pico|Procure a amostra mais distante do zero, acima ou abaixo. Um único estalo pode definir o pico de um trecho inteiro.
peak,peaks,digital ceiling|Peak|Find the sample farthest from zero in either direction. A single click can set the peak for an entire passage.
pico,picos,techo digital|Pico|Busca la muestra más alejada de cero en cualquiera de los dos sentidos. Un chasquido puede definir el pico de todo el fragmento.
शिखर,पीक|शिखर|शून्य से सबसे दूर का सैंपल देखें, ऊपर या नीचे। एक चटक भी पूरे हिस्से का शिखर तय कर सकती है।
القمة,القمم,الذروة|الذروة|ابحث عن أبعد عيّنة عن الصفر في أيّ من الاتجاهين. قد تحدّد طقّة واحدة ذروة مقطع كامل.
峰值,峰,峰顶|峰值|找出离零最远的采样值，正负都算。一声短促的脆响就能决定整段的峰值。`);
 add('crest','crest','rms',`
fator de crista,crista|Fator de crista|Compare o pico com o RMS em decibéis. Quanto maior a distância, mais o instante forte se destaca do resto.
crest factor,crest|Crest factor|Compare peak and RMS levels in decibels. The wider the gap, the more a brief peak stands out.
factor de cresta,cresta|Factor de cresta|Compara el pico y el nivel RMS en decibelios. Cuanto mayor es la distancia, más sobresale el pico.
क्रेस्ट फ़ैक्टर,शिखर गुणांक|क्रेस्ट फ़ैक्टर|शिखर और RMS के स्तर की तुलना डेसीबल में करें। अंतर जितना बड़ा है, शिखर उतना ही उभरता है।
عامل القمة,معامل القمة|عامل القمة|قارن الذروة بمستوى RMS بالديسيبل. كلما اتّسع الفرق برزت الذروة أكثر عن بقية المقطع.
峰值因数,峰值系数,波峰因数|峰值因数|比较峰值和 RMS 的分贝数。两者相差越大，短促的峰值在这一段里就越突出。`);
 add('dbfs','peak','db',`
dbfs|dBFS · Nível digital|Um pico de 0 dBFS alcança a referência de escala cheia. A −6 dBFS, tem cerca de metade dessa amplitude. O volume na sala depende do equipamento.
dBFS|dBFS · Digital level|A 0 dBFS peak reaches the full-scale reference. At −6 dBFS it has about half that amplitude. Room loudness depends on playback equipment.
dBFS|dBFS · Nivel digital|Un pico de 0 dBFS alcanza la referencia de escala completa. A −6 dBFS tiene casi la mitad de amplitud. El volumen en la sala depende del equipo.
dBFS|dBFS · डिजिटल स्तर|0 dBFS पर शिखर पूरे पैमाने की सीमा तक पहुँचता है। −6 dBFS पर आयाम लगभग आधा है। कमरे में सुनाई देने वाला स्तर उपकरण पर निर्भर है।
dBFS|dBFS · المستوى الرقمي|عند ⁦0 dBFS⁩ تبلغ الذروة مرجع السعة الكاملة. عند ⁦−6 dBFS⁩ تبلغ نحو نصفها. يعتمد علوّ الصوت في الغرفة على جهاز التشغيل.
dBFS|dBFS · 数字电平|峰值为 0 dBFS 时达到数字满刻度参考值。−6 dBFS 的峰值振幅约为它的一半。房间里的实际响度还取决于播放设备。`);
 add('db','rms','power',`
db,decibéis,ganho,detalhe,contraste|dB · Decibéis|Um ganho de +6 dB quase dobra a amplitude. −6 dB deixa cerca de metade. No espectro, o piso de −78 dB revela detalhes que ficam abaixo de −48 dB.
dB,decibels,gain,detail,contrast|dB · Decibels|A gain of +6 dB nearly doubles amplitude. −6 dB roughly halves it. A spectrum floor of −78 dB reveals details below −48 dB.
dB,decibelios,ganancia,detalle,contraste|dB · Decibelios|Una ganancia de +6 dB casi duplica la amplitud. −6 dB deja cerca de la mitad. El umbral de −78 dB revela detalles por debajo de −48 dB.
dB,डेसीबल,गेन,विवरण,कंट्रास्ट|dB · डेसीबल|+6 dB से आयाम लगभग दोगुना और −6 dB से आधा हो जाता है। −78 dB की सीमा पर −48 dB के नीचे की बारीकियाँ दिखती हैं।
dB,ديسيبل,الكسب,التفاصيل,التباين|dB · ديسيبل|يزيد كسب ⁦+6 dB⁩ السعة إلى نحو الضعف، ويخفضها ⁦−6 dB⁩ إلى النصف تقريبًا. يكشف حدّ ⁦−78 dB⁩ تفاصيل تحت ⁦−48 dB⁩.
dB,分贝,增益,细节,对比度|dB · 分贝|增益 +6 dB 大约让振幅翻倍，−6 dB 则约减半。把频谱下限调到 −78 dB，就能看到 −48 dB 以下的细节。`);
 add('centroid','center','rolloff',`
centroide,centro de gravidade|Centroide|Imagine equilibrar o espectro numa régua em Hz. Cada frequência pesa de acordo com a potência. O ponto de equilíbrio pode cair entre dois picos.
centroid,spectral centroid,centre of gravity|Spectral centroid|Balance the spectrum on a ruler in Hz. Weight each frequency by its power. The balancing point can fall between peaks.
centroide,centro de gravedad|Centroide|Equilibra el espectro en una regla en Hz. Cada frecuencia pesa según su potencia. El punto de equilibrio puede caer entre dos picos.
केंद्रक,केंद्र,सेंट्रॉइड|स्पेक्ट्रम का संतुलन|हर्ट्ज़ के पैमाने पर हर आवृत्ति को उसकी शक्ति के हिसाब से भार दें। संतुलन का बिंदु दो शिखरों के बीच भी हो सकता है।
المركز الطيفي,مركز الثقل|مركز ثقل الطيف|وازن الطيف على مسطرة بالهرتز. لكل تردد وزن يتناسب مع قدرته. قد تقع نقطة التوازن بين قمتين.
频谱质心,质心,重心|频谱质心|想象一把以赫兹为刻度的尺子，每个频率的重量由功率决定。尺子的平衡点可能落在两个峰之间。`);
 add('rolloff','roll','centroid',`
limite de 85%,85%|Limite de 85%|Some a potência medida do grave ao agudo. A linha marca o fim da primeira faixa que alcança 85% dessa soma. Ainda pode haver som acima dela.
85% threshold,85%,rolloff,roll-off|85% threshold|Add the measured power from low to high. The line marks the upper edge of the first band where the sum reaches 85% of that total. Sound can still lie above it.
límite del 85%,límite del 85 %,85%,85 %,umbral|Límite del 85 %|Suma la potencia medida de graves a agudos. La línea marca el final de la primera banda en la que se alcanza el 85 % de esa suma. Aún puede haber sonido por encima.
85% सीमा,85%|85% की सीमा|नीची से ऊँची आवृत्तियों तक मापी गई शक्ति जोड़ें। जहाँ पहली बार इस कुल का 85% पूरा हो, उस पट्टी के अंत में रेखा है। उसके आगे भी ध्वनि हो सकती है।
حد 85%,85%,85٪,٨٥٪|حدّ 85٪|نجمع القدرة المقاسة من الترددات المنخفضة إلى العالية. يقع الخط في نهاية أول نطاق يبلغ فيه المجموع 85٪ من القدرة المقاسة. قد يبقى صوت فوقه.
85% 界限,85%,滚降频率|85% 截止点|从低频到高频累加测得的功率。第一次达到测量总功率 85% 的频段，其上边界就是图中的线。线外仍可能有声音。
`);
 add('khz','sample','rate',`
khz,amostras/s,amostras,amostra,análise,player|kHz · Milhares de hertz|A 48 kHz, cada canal tem 48 mil amostras por segundo. Arquivo, análise e reprodução podem usar taxas diferentes.
kHz,samples/s,samples,sample,analysis,player|kHz · Thousands of hertz|At 48 kHz each channel has 48,000 samples per second. File, analysis and playback rates can differ.
kHz,muestras/s,muestras,muestra,análisis,reproductor|kHz · Miles de hercios|A 48 kHz hay 48 000 muestras por segundo en cada canal. El archivo, el análisis y la reproducción pueden usar tasas distintas.
kHz,किलोहर्ट्ज़,सैंपल,विश्लेषण,प्लेयर|kHz · हज़ार हर्ट्ज़|48 kHz पर हर चैनल में प्रति सेकंड 48,000 सैंपल हैं। फ़ाइल, विश्लेषण और प्लेयर की दरें अलग हो सकती हैं।
kHz,كيلوهرتز,العيّنات,التحليل,المشغّل|kHz · آلاف الهرتز|عند 48 كيلوهرتز لكل قناة 48000 عيّنة في الثانية. قد تختلف معدلات الملف والتحليل والتشغيل.
kHz,千赫,样本,采样点,分析,播放器|kHz · 千赫|48 kHz 表示每个声道每秒采样 48,000 次。文件、分析和播放使用的采样率可能不同。`);
 add('nyquist','nyquist','khz',`
nyquist,reamostrado,reamostragem|Limite de Nyquist|Ao reduzir a taxa para 24 kHz, filtramos antes de 12 kHz, metade da nova taxa. Sem esse cuidado, agudos poderiam reaparecer como tons mais graves.
Nyquist,resampled,resampling|Nyquist limit|When dropping to 24 kHz, the filter rolls off before 12 kHz, half the new rate. Otherwise high tones could reappear at lower frequencies.
Nyquist,remuestreado,remuestreo|Límite de Nyquist|Al bajar a 24 kHz, el filtro atenúa antes de 12 kHz, la mitad de la nueva tasa. Sin este paso, los agudos podrían reaparecer como tonos más graves.
Nyquist,नाइक्विस्ट,रीसैंपल|नाइक्विस्ट सीमा|दर घटाकर 24 kHz करने से पहले फ़िल्टर 12 kHz से थोड़ा नीचे ही असर करता है। वरना ऊँचे सुर नीचे के सुर बनकर सुनाई दे सकते हैं।
Nyquist,نايكويست,إعادة أخذ العينات|حدّ نايكويست|عند الخفض إلى 24 كيلوهرتز يبدأ التخفيف قبل 12 كيلوهرتز، أي نصف المعدّل الجديد. وإلا فقد تظهر النغمات الحادّة كترددات منخفضة.
Nyquist,奈奎斯特,重采样|奈奎斯特频率|采样率降到 24 kHz 时，滤波器在新采样率的一半，也就是 12 kHz 之前就开始衰减。否则高频可能混叠成较低的音。`);
 add('bits','steps','float',`
bits,bit,quantizado,quantização|Bits por amostra|Quantizar é arredondar para o nível mais próximo. Com 8 bits inteiros há 256 níveis e com 16 há 65.536. Ouça o fim de uma nota em 8 bits, aqui sem ruído de dither.
bits,bit,quantized,quantised,quantization|Bits per sample|Quantizing rounds to the nearest level. An 8-bit integer gives 256 levels, a 16-bit one gives 65,536. Listen to a note fade at 8 bits, here without added dither noise.
bits,bit,cuantizado,cuantización|Bits por muestra|Cuantizar es redondear al nivel más cercano. Con 8 bits enteros hay 256 niveles y con 16 hay 65 536. Escucha cómo termina una nota a 8 bits, aquí sin ruido de dither.
बिट,बिट्स,क्वांटाइज़|प्रति सैंपल बिट|हर मान को सबसे नज़दीकी स्तर तक गोल करते हैं। 8 बिट में 256 और 16 बिट में 65,536 स्तर हैं। 8 बिट पर बुझते सुर को सुनें। यहाँ अतिरिक्त शोर नहीं मिलाया जाता।
بت,بتات,تكميم|البتات لكل عيّنة|التكميم تقريب لأقرب مستوى. مع 8 بتات صحيحة هناك 256 مستوى ومع 16 بتًا هناك 65536. استمع إلى تلاشي نغمة عند 8 بتات من دون ضجيج مضاف.
bit,位深,量化,比特|每个采样点的位数|量化就是舍入到最近的电平。8 位整数有 256 级，16 位有 65,536 级。听听 8 位下逐渐消失的尾音，这里没有加入抖动噪声。`);
 add('float','steps','bits',`
float 32,ponto flutuante|Float 32|A vírgula pode mudar de lugar. Com 32 bits por valor, o player trabalha com sinais muito fracos ou fortes. O espaço entre níveis depende do valor.
Float 32,floating point|32-bit float|The decimal point can move. With 32 bits per value the player handles very small and very large signals. Level spacing depends on the value.
Float 32,coma flotante|Coma flotante de 32 bits|La coma puede moverse. Con 32 bits por valor el reproductor maneja señales muy débiles o fuertes. La separación entre niveles depende del valor.
Float 32,फ़्लोट|32 बिट फ़्लोट|दशमलव बिंदु खिसक सकता है। हर मान के लिए 32 बिट से प्लेयर बहुत छोटे और बड़े संकेत सँभालता है। स्तरों का अंतर मान पर निर्भर है।
Float 32,عائم|فاصلة عائمة من 32 بتًا|تتحرّك الفاصلة العشرية. مع 32 بتًا لكل قيمة يعالج المشغّل إشارات ضعيفة جدًا أو قوية. تتغيّر المسافة بين المستويات حسب القيمة.
Float 32,浮点,浮点数|32 位浮点|小数点可以移动。播放器用 32 位表示每个数值，能处理很弱或很强的信号。相邻可表示数值的间距随数值大小而变化。`);
 add('bitrate','sample','format',`
bps,pcm,pcm equivalente,arquivo  ·  média,arquivo|bps · Bits por segundo|PCM guarda uma sequência de amostras. Multiplique taxa, bits por amostra e canais. A média do arquivo também reflete compressão e cabeçalhos.
bps,PCM,PCM equivalent,file|bps · Bits per second|PCM stores a series of samples. Multiply sample rate by bits per sample and channel count. The file average also reflects compression and headers.
bps,PCM,PCM equivalente,archivo|bps · Bits por segundo|PCM guarda una serie de muestras. Multiplica tasa, bits por muestra y canales. La media del archivo también refleja la compresión y las cabeceras.
bps,PCM,फ़ाइल|bps · प्रति सेकंड बिट|PCM सैंपल की एक शृंखला है। सैंपल दर, प्रति सैंपल बिट और चैनलों की संख्या गुणा करें। फ़ाइल के औसत पर संपीड़न और हेडर भी असर डालते हैं।
bps,PCM,الملف|bps · بتات في الثانية|يخزّن PCM سلسلة عيّنات. اضرب معدل العيّنات في عدد البتات لكل عيّنة ثم في عدد القنوات. يتأثر متوسط الملف أيضًا بالضغط والترويسات.
bps,PCM,文件|bps · 每秒比特数|PCM 保存一连串采样值。把采样率乘以每个样本的位数，再乘以声道数。文件平均码率还会受压缩和文件头影响。`);
 add('format','sample','bitrate',`
flac,wav,formato,compressão|Formato e compressão|Comprimir um arquivo reduz os dados necessários para guardá-lo. O FLAC recupera todas as amostras. O WAV é um recipiente que pode guardar PCM diretamente.
FLAC,WAV,format,compression|Format and compression|File compression cuts storage needs. FLAC restores every sample exactly. WAV is a container that can hold PCM directly.
FLAC,WAV,formato,compresión|Formato y compresión|La compresión reduce el espacio que ocupa un archivo. FLAC recupera todas las muestras. WAV es un contenedor que puede guardar PCM directamente.
FLAC,WAV,फ़ॉर्मैट,संपीड़न|फ़ॉर्मैट और संपीड़न|संपीड़न से फ़ाइल कम जगह लेती है। FLAC हर सैंपल को ज्यों का त्यों लौटाता है। WAV के भीतर सीधे PCM रखा जा सकता है।
FLAC,WAV,الصيغة,الضغط|الصيغة والضغط|يقلّل ضغط الملف المساحة اللازمة لحفظه. يستعيد FLAC كل عيّنة بدقة. أمّا WAV فحاوية يمكن أن تخزّن PCM مباشرة.
FLAC,WAV,格式,压缩|文件格式与压缩|文件压缩能节省存储空间。FLAC 可以无损还原每个采样值。WAV 是一种容器，可以直接存放 PCM。`);
 add('cancel','cancel','phase',`
cancelamento,cancelar,cancelam,anular,opostas,opostos|Cancelamento|Some duas ondas. Se a cada instante elas tiverem o mesmo tamanho e sinais contrários, o resultado é silêncio.
cancellation,cancel,opposite|Cancellation|Add two waves. If their values are equal in size and opposite in sign at every instant, the result is silence.
cancelación,cancelar,anular,opuestas|Cancelación|Suma dos ondas. Si en cada instante tienen la misma magnitud y signos opuestos, el resultado es silencio.
रद्द,निरस्तीकरण|तरंगों का कटना|दो तरंगें जोड़ें। हर पल मान बराबर हों लेकिन चिह्न उलटे हों तो नतीजा ख़ामोशी है।
الإلغاء,التلاشي,متعاكسة|الإلغاء|اجمع موجتين. إذا تساوت قيمتاهما في المقدار وتعاكستا في الإشارة في كل لحظة، فالنتيجة صمت.
抵消,相消,反相|抵消|把两路波形相加。如果每一刻的数值大小相同、正负相反，相加的结果就是静音。`);
 add('eq','filter','io',`
estúdio,eq,equalizador,compensação|Equalizador|Cada ponto ajusta uma faixa. Com Evitar saturação, a linha verde mostra quanto o volume de todas as faixas desce para compensar os reforços.
studio,EQ,equalizer,equaliser,compensation|Equalizer|Each point adjusts one band. With Prevent clipping on, the green line shows how much all bands are turned down to offset boosts.
estudio,EQ,ecualizador,compensación|Ecualizador|Cada punto ajusta una banda. Con Evitar saturación, la línea verde indica cuánto baja el volumen de todas las bandas para compensar los realces.
स्टूडियो,EQ,इक्वलाइज़र,भरपाई|इक्वलाइज़र|हर बिंदु एक बैंड बदलता है। क्लिपिंग रोकने पर हरी रेखा दिखाती है कि बढ़े हुए गेन की भरपाई के लिए सभी बैंड कितने घटे हैं।
الاستوديو,EQ,المعادل,التعويض|معادل الترددات|تضبط كل نقطة نطاقًا. عند تفعيل منع القصّ يوضّح الخط الأخضر مقدار خفض جميع النطاقات لتعويض الزيادة.
工作室,EQ,均衡器,补偿|均衡器|每个点调节一个频段。开启防止削波后，绿线表示为抵消增益而对所有频段统一降低的电平。`);
 add('io','peak','dbfs',`
entrada,saída,original,efeitos,retorno,captura|Entrada e saída|Compare os sinais antes do volume do player. A proteção suaviza picos acima de 94% da escala. Sem ela, os picos que passam de 0 dBFS são cortados. O microfone fica só na análise.
input,output,original,effects,capture|Input and output|Compare signals before player volume. Protection softens peaks above 94% of full scale. Without it, peaks over 0 dBFS are clipped. The mic is for analysis only.
entrada,salida,original,efectos,captura|Entrada y salida|Compara las señales antes del volumen del reproductor. La protección suaviza los picos por encima del 94 % de la escala. Sin ella, los que superan 0 dBFS se recortan. El micro solo analiza.
इनपुट,आउटपुट,मूल,इफ़ेक्ट|इनपुट और आउटपुट|प्लेयर के वॉल्यूम से पहले संकेतों की तुलना करें। सुरक्षा 94% से ऊँचे शिखर नरम करती है। इसके बिना 0 dBFS के ऊपर शिखर कटते हैं। माइक केवल विश्लेषण के लिए है।
الدخل,الخرج,الإدخال,الإخراج,المؤثرات|الدخل والخرج|قارن الإشارتين قبل ضبط مستوى المشغّل. تلطّف الحماية القمم فوق 94٪ من السعة، وبدونها تُقصّ القمم فوق 0 dBFS. الميكروفون للتحليل فقط.
输入,输出,原声,效果,采集|输入与输出|在播放器调节音量前比较信号。保护功能会柔化超过满刻度 94% 的峰值。关闭时，超过 0 dBFS 的峰值会被削平。麦克风仅用于分析。`);
 add('room','room','eq',`
reverberação,seco,sala,arena,estádio,reflexo,reflexões,cauda,corte|O som de um espaço|Ouça o intervalo até o primeiro reflexo. A cauda mostra como os ecos vão sumindo. O corte suaviza os agudos. Seco remove o espaço simulado.
reverb,reverberation,dry,room,arena,stadium,reflection,tail,cutoff|The sound of a space|Listen for the delay before the first reflection. The tail shows echoes dying away. The cutoff softens high frequencies. Dry removes the simulated space.
reverberación,seco,sala,arena,estadio,reflejo,cola,corte|El sonido de un espacio|Escucha el retardo del primer reflejo. La cola muestra cómo se apagan los ecos. El corte suaviza los agudos. Seco quita el espacio simulado.
गूँज,रीवर्ब,कमरा,एरीना,स्टेडियम,सूखा,कटऑफ़|जगह की आवाज़|पहली परावर्तित आवाज़ आने की देरी सुनें। गूँज धीरे-धीरे मिटती है। कटऑफ़ ऊँची आवृत्तियाँ घटाता है। सूखे संकेत में यह असर नहीं है।
الصدى,جاف,قاعة,غرفة,ملعب,الانعكاس,الذيل|صوت المكان|استمع إلى التأخير قبل أول انعكاس. يبيّن الذيل تلاشي الصدى. يخفّف القطع الترددات العالية، ويزيل الوضع الجاف محاكاة المكان.
混响,干声,房间,场馆,体育场,反射,尾音,截止|空间的声音|听听第一次反射要等多久。尾音展示回声如何消退，截止频率控制高频衰减。切回干声就能去掉模拟的空间感。`);
 add('history','time','seconds',`
estatísticas,medida,medidas,acumulado,total,histórico,analisado,faixa|Tempo analisado|A coluna do meio mostra os últimos 5 ou 30 segundos, ou o tempo acumulado desde o início da faixa. Ao vivo, usa o histórico disponível.
statistics,metric,metrics,cumulative,total,history|Time analysed|The middle column shows the last 5 or 30 seconds, or the time since the track began. Live sources use the available history.
estadísticas,medida,medidas,acumulado,total,historial|Tiempo analizado|La columna central muestra los últimos 5 o 30 segundos o el tiempo acumulado desde el inicio. En directo usa el historial disponible.
आँकड़े,माप,कुल,इतिहास|विश्लेषण की अवधि|बीच के कॉलम में पिछले 5 या 30 सेकंड या गाने की शुरुआत से अब तक का समय दिखता है। लाइव में उपलब्ध इतिहास का उपयोग होता है।
إحصاءات,القياسات,القياس,المجموع,السجل|مدة التحليل|يعرض العمود الأوسط آخر 5 أو 30 ثانية أو المدة منذ بداية المقطع. يستخدم البث المباشر السجل المتاح.
统计数据,指标,统计,累计,历史|分析时长|中间一列显示最近 5 秒、30 秒或从乐曲开始至今的累计数据。直播使用可用的历史记录。`);
 add('drivers','bass','bass',`
banda larga,subwoofer,tweeter|Qual alto-falante toca cada faixa?|O sub reforça os graves profundos e o tweeter, os agudos. Um falante comum de banda larga cobre boa parte dos três, com menos força nos extremos.
full range,subwoofer,tweeter|Which speaker plays each band?|A subwoofer adds deep bass and a tweeter handles highs. A full-range speaker covers much of all three bands, with less power at the extremes.
altavoz de rango completo,subwoofer,tweeter|¿Qué altavoz reproduce cada banda?|Un subwoofer refuerza los graves más profundos y un tweeter reproduce los agudos. Un altavoz de rango completo cubre buena parte de las tres bandas, con menos potencia en los extremos.
फ़ुल-रेंज स्पीकर,सबवूफ़र,ट्वीटर|कौन-सा स्पीकर कौन-सा बैंड बजाता है?|सबवूफ़र गहरे बास को उभारता है और ट्वीटर ऊँची आवृत्तियाँ बजाता है। फ़ुल-रेंज स्पीकर तीनों बैंड का ज़्यादातर हिस्सा बजाता है, लेकिन दोनों सिरों पर कम असरदार होता है।
مكبّر صوت كامل النطاق,مكبّر صوت للترددات المنخفضة جدًا,مكبّر صوت للترددات العالية|أي مكبّر صوت يشغّل كل نطاق؟|يعزّز مكبّر الترددات المنخفضة جدًا الجهير العميق، ويتولّى مكبّر الترددات العالية الأصوات الحادّة. يغطي مكبّر كامل النطاق معظم النطاقات الثلاثة، بأداء أضعف عند الطرفين.
全频扬声器,超低音扬声器,高音扬声器|各频段分别由哪种扬声器播放？|超低音扬声器增强低频下端，高音扬声器负责高频。全频扬声器能覆盖三个频段的大部分，但在两端表现较弱。`);

 const diagrams=[
  ['E','D','Pico','Grave','Agudo','Log','Linear','direto','cauda','ataques','tempo','Exemplo'],
  ['L','R','Peak','Low','High','Log','Linear','direct','tail','attacks','time','Example'],
  ['L','R','Pico','Grave','Agudo','Log','Lineal','directo','cola','ataques','tiempo','Ejemplo'],
  ['L','R','शिखर','नीचे','ऊपर','लॉग','रैखिक','सीधा','गूँज','अटैक','समय','उदाहरण'],
  ['L','R','الذروة','غليظ','حادّ','لوغاريتمي','خطّي','مباشر','ذيل','بدايات','زمن','مثال'],
  ['L','R','峰值','低频','高频','对数','线性','直达声','尾音','起音','时间','示例']
 ];
 const bands=['bass','mid','treble','kick','snare','voice','brightness'];
 const locales=new Map();
 // Localized prose can expose several concepts in one caption. Build the
 // dictionary once per language. Never search translated text for PT words.
 function dictionary(lang=language()){
  if(locales.has(lang))return locales.get(lang);
  const index=languages.indexOf(lang),entries=new Map(),ids=new Map(),aliases=new Map();
  for(const row of catalog){
   const {id,diagram,related,key,copy}=row;
   const [words,title,description]=copy[index];
   const entry={id,key,diagram,related,title,description};
   const band=bands.indexOf(id);
   if(band!==-1)entry.band=band;
   ids.set(id,entry);
   for(const word of copy[0][0].split(','))entries.set(word.toLowerCase(),entry);
   for(const word of words.split(','))aliases.set(word.toLowerCase(),entry);
  }
  const words=[...aliases.keys()].sort((a,b)=>b.length-a.length).map(s=>s.replace(/[.*+?^${()|[\]\\]/g,'\\$&')).join('|');
  const boundary=lang==='zh-CN'?'[a-zA-Z]':'[\\p{L}\\p{M}]';
  const pattern=new RegExp('(?<!'+boundary+')('+words+')(?!'+boundary+')','giu');
  const result={lang,entries,ids,aliases,pattern,labels:diagrams[index]};
  locales.set(lang,result);return result;
 }
 const mint='#71e5cb',ice='#e5f9ed',copper='#ffae73',dim='#416170',blue='#9dc7ff';
 // These examples use synthetic amplitudes. The spectral sketches have
 // ordered bands, without calibrated Hz positions between the endpoints.
 function diagramScales(type){
  const {axis,axes}=RepriseInterface;
  if(!type||type==='scales')return '';
  if(type==='median')return axis('Posição','Ordinal');
  const spectrum=['spectrum','bass','mid','treble','air','kick','snare','voice','center','roll','filter'].includes(type);
  const x=spectrum?axis('Frequência','Por bandas'):type==='nyquist'?axis('Hz'):axis('Tempo');
  return axes('→ '+x,'↑ '+axis('Amplitude'));
 }
 function diagram(g,type,t,w,h,labels,captionSize){
  const {frequencyColors:bands,frequencyIndex}=RepriseInterface;
  const [L,R,peakName,low,high,logName,linearName,direct,tail,attacks,time]=labels;
  const tau=Math.PI*2,phase=t*tau;
  const stroke=(a,b,c,d,color=dim,width=1)=>{
   g.beginPath();g.moveTo(a*w,b*h);g.lineTo(c*w,d*h);g.strokeStyle=color;g.lineWidth=width;g.stroke();
  };
  const label=(s,x,y,color=ice)=>{
   g.fillStyle=color;g.textAlign='center';g.fillText(s,w*x,h*y);
  };
  const dot=(x,y,r,col)=>{g.beginPath();g.arc(w*x,h*y,r,0,tau);g.fillStyle=col;g.fill();};
  function wave(from,to,centre,fn,color,steps=120){
   stroke(from,centre,to,centre);
   g.beginPath();
   for(let i=0;i<=steps;i++)g.lineTo((from+(to-from)*i/steps)*w,h*(centre+fn(i/steps)));
   g.strokeStyle=color;g.lineWidth=1.7;g.stroke();
  }
  if(['left','right','stereo','mono','side','correlation','phase','cancel'].includes(type)){
   const offset=type==='phase'?Math.PI*(1-Math.cos(phase))*.5:Math.PI;
   const l=x=>.17*Math.sin(3*tau*x-phase);
   const r=x=>['correlation','cancel','phase'].includes(type)
    ?.17*Math.sin(3*tau*x-phase+offset):.14*Math.sin(4*tau*x-phase);
   const leftInk='#7dd8ff',rightInk='#e2b5ff',result=type==='side'?'#f7d36f':ice;
   label(L,.03,.24,leftInk);label(R,.03,.76,rightInk);
   wave(.08,.43,.24,l,leftInk);wave(.08,.43,.76,r,rightInk);
   if(type==='mono'||type==='side'||type==='cancel'){
    const sign=type==='side'?-1:1;
    label(sign>0?'+':'−',.5,.5);
    wave(.59,.99,.5,x=>(l(x)+sign*r(x))*.5,result);
    label('('+L+(sign>0?' + ':' − ')+R+') / 2',.79,.13,result);
   }else if(type==='left'||type==='right'){
    const left=type==='left';
    label(left?L:R,.54,.5,result);wave(.65,.99,.5,left?l:r,left?leftInk:rightInk);
   }else{
    label(type==='correlation'?'−1':type==='phase'?Math.round(offset*180/Math.PI)+'°':L+' ≠ '+R,.54,.5,result);
    wave(.65,.99,.5,l,leftInk);wave(.65,.99,.5,r,rightInk);
   }
  }else if(type==='fft'){
   // The same 1.5 periods of a 220 Hz tone and its 3rd and 10th harmonics
   // travel together. At full separation their pointwise sum is the top trace.
   const split=Math.max(0,Math.min(1,(Math.min(t,1-t)-.055)/.235));
   const open=split*split*(3-2*split);
   const bass=x=>-.105*Math.sin(x),mid=x=>-.066*Math.sin(3*x+.7),treble=x=>-.043*Math.sin(10*x);
   const sum=x=>bass(x)+mid(x)+treble(x);
   const angle=u=>tau*1.5*u-phase;
   const centre=.5-.285*open,gain=1.9-.9*open;
   // Keep the curves readable if there's too little height for four labels.
   const captions=h*.195>=captionSize;
   const start=captions?.02+.17*open:.02;
   g.save();g.lineJoin='round';g.textAlign='right';
   const alpha=g.globalAlpha;
   function caption(text,row,color){
    if(!captions||open<=.7)return;
    g.globalAlpha=alpha*(open-.7)/.3;g.fillStyle=color;
    g.fillText(text,.155*w,row*h,.15*w);
   }
   if(open>0){
    for(const [hz,y,signal] of [[220,.54,bass],[660,.735,mid],[2200,.93,treble]]){
     const color=bands[frequencyIndex(hz)],row=centre+(y-centre)*open;
     g.globalAlpha=alpha*open;
     wave(start,.99,row,u=>{
      const x=angle(u);
      return gain*((1-open)*sum(x)+open*signal(x));
     },color,300);
     caption(hz+' Hz',row,color);
    }
    caption(RepriseInterface.t('Onda'),centre,ice);
   }
   g.globalAlpha=alpha;
   wave(start,.99,centre,u=>gain*sum(angle(u)),ice,300);
   g.restore();
  }else if(type==='filter'||type==='nyquist'){
   const edge=type==='nyquist'?.5:.72;
   const fn=x=>1/(1+Math.exp(45*(x-edge+.037)))*(type==='nyquist'?1:1/(1+Math.exp(45*(.27-x))));
   if(type==='filter')stroke(.27,.12,.27,.72,dim);
   stroke(edge,.12,edge,.72,dim);
   for(let i=0;i<48;i++){
    const x=(i+.5)/48,y=.28+.2*Math.sin(phase+i*.42)+.12*Math.cos(i*.7);
    stroke(x,.72,x,.72-y,dim,w/76);
    stroke(x,.72,x,.72-y*fn(x),mint,w/76);
   }
   wave(.01,.99,.72,u=>-.61*fn(.01+.98*u),copper);
   label(low,.08,.91);label(high,.91,.91);
   if(type==='nyquist')label('12 kHz',.5,.91,copper);
  }else if(type==='median'){
   const values=[400,100,900,300,200],order=[3,0,4,2,1];
   values.forEach((v,i)=>{
    const x=.1+.2*i,u=.1+.2*order[i],active=order[i]===2;
    label(v,x,.13,active?copper:ice);
    stroke(x,.31,u,.61,active?copper:dim);
    dot(x+(u-x)*t,.31+.3*t,active?3:1.8,active?copper:mint);
    label(v,u,.81,active?copper:mint);
   });
   stroke(.43,.99,.57,.99,copper,2);
  }else if(['beat','time','attack','room'].includes(type)){
   const isRoom=type==='room',isAttack=type==='attack';
   stroke(.02,.73,.98,.73);
   for(let i=0;i<=80;i++){
    const x=.02+i*.012;
    const volume=isRoom?i===0?1:i<9?0:.72*Math.exp(-(i-9)/18):
     isAttack?Math.max(...[0,15,20,50,61].map(j=>i>=j?Math.exp((j-i)/3):0)):
     type==='beat'?(i%40===0?1:.08):(i%20===0?1:.12);
    stroke(x,.73,x,.73-.62*volume,i===0||isAttack||isRoom?copper:mint,volume>.8?2.5:1);
   }
   dot(.02+.96*t,.73,3,ice);
   label(isRoom?direct:isAttack?attacks:'0',.11,.92);
   label(isRoom?tail:isAttack?time+' →':'1 s',.87,.92);
   if(type==='beat'||type==='time')label(type==='beat'?'500 ms':'½ s',.5,.92,blue);
  }else if(type==='scales'){
   // The two rulers span exactly the same three reference pitches.
   const left=.31,right=.91,span=right-left;
   const middle=left+span/2,linear=left+span/3;
   stroke(middle,.34,linear,.66,dim);
   for(const [y,x,caption] of [[.34,middle,logName],[.66,linear,linearName]]){
    g.fillStyle=ice;g.textAlign='center';g.fillText(caption,w*.115,h*y,w*.22);
    stroke(left,y,right,y,dim);
    for(const [u,hz] of [[left,110],[x,220],[right,440]]){
     const shade=bands[frequencyIndex(hz)];
     dot(u,y,2.6,shade);
     label(hz,u,y<.5?.11:.9,shade);
    }
   }
   const k=.5-.5*Math.cos(t*tau);
   dot(middle+(linear-middle)*k,.34+.32*k,3.4,ice);
  }else if(['hz','partials'].includes(type)){
   const times=type==='partials'?[1,2,3]:[1,2,4];
   for(let i=0;i<times.length;i++){
    const x=i/times.length,step=1/times.length;
    const hz=(type==='partials'?440:220)*times[i];
    wave(x+.012,x+step-.012,.39,u=>.25*Math.sin(tau*times[i]*u-phase*times[i]),bands[frequencyIndex(hz)]);
    label(hz+' Hz',x+step/2,.88);
   }
  }else if(['rms','peak','crest','sample','steps'].includes(type)){
   const signal=x=>.34*Math.sin(tau*3*x-phase)*(.75+.25*Math.cos(x*2*tau));
   if(type==='steps'||type==='sample')wave(0,1,.53,signal,dim);
   if(type==='steps')wave(0,1,.53,x=>Math.round(signal(x)*6)/6,copper);
   else if(type==='sample'){
    const n=24;
    for(let i=0;i<=n;i++){const x=i/n;stroke(x,.53,x,.53+signal(x),blue);dot(x,.53+signal(x),2.3,mint);}
   }else{
    const a=Array.from({length:120},(_,i)=>signal(i/120));
    const peak=Math.max(...a.map(Math.abs)),rms=Math.sqrt(a.reduce((s,x)=>s+x*x,0)/120);
    wave(0,.74,.53,signal,mint);
    if(type!=='rms'){stroke(0,.53-peak,.76,.53-peak,copper);label(peakName,.87,.53-peak,copper);}
    if(type!=='peak'){stroke(0,.53-rms,.76,.53-rms,blue);label('RMS',.87,.53-rms+(type==='crest'?.14:0),blue);}
   }
  }else{
   const ranges={bass:[0,7],mid:[8,15],treble:[16,23],air:[19,22],voice:[13,18],kick:[2,4],snare:[6,9]};
   const [lo,hi]=ranges[type]||[0,23];
   const vals=Array.from({length:24},(_,i)=>.35+.2*Math.sin(i*.76+phase)+.1*Math.cos(i*2+phase));
   const total=vals.reduce((a,b)=>a+b,0);
   let sum=0,avg=0,end=0;
   vals.forEach((a,i)=>{
    sum+=a;avg+=a*(i+.5)/24;
    if(!end&&sum>=total*.85)end=(i+1)/24;
    stroke((i+.5)/24,.7,(i+.5)/24,.7-a,i<lo||i>hi?dim:bands[Math.floor(i/8)],w/34);
   });
   if(type==='roll'||type==='center'){
    const x=type==='roll'?end:avg/total;stroke(x,.02,x,.78,copper,2);dot(x,.7,3,copper);
   }
   label(low,.08,.91);label(high,.91,.91);
  }
 }

 function wrap(g,source,max,lang){
  if(g.measureText(source).width<=max)return [source];
  const pieces=lang==='zh-CN'
   ?source.match(/[a-zA-Z\d.,]+|./gu)
   :source.match(/⁦.*?⁩|\S+|\s+/gu);
  let line='';const result=[];
  for(let piece of pieces){
   if(!piece.trim()&&!line)continue;
   if(line&&g.measureText(line+piece).width>max){
    const hang=/^[。！，、？）]/u.test(piece)&&line.length>1;
    result.push((hang?line.slice(0,-1):line).trimEnd());
    line=hang?line.slice(-1):'';
   }
   if(g.measureText(piece).width>max){
    for(const char of piece){
     if(g.measureText(line+char).width>max){result.push(line);line='';}
     line+=char;
    }
   }else line+=line?piece:piece.trimStart();
  }
  if(line.trim())result.push(line.trimEnd());
  return result;
 }
 class Guide{
  constructor(){this.targets=[];this.words=dictionary();}
  static get entries(){return dictionary().entries;}
  begin(g,help=false){
   this.targets.length=0;this.words=dictionary();
   this.help=help;
   this.toStage=g?.getTransform().inverse();
  }
  mark(g,value,x,y,size,align,width,source=value,semanticId){
   if(g.globalAlpha<.67||typeof value!=='string'||!value)return;
   const {entries,ids,pattern,aliases,lang}=this.words;
   const explicit=semanticId&&(ids.get(semanticId)||entries.get(String(semanticId).toLowerCase()));
   const special=source==='E'?'esquerda':source==='D'?'direita':source==='?'?'ajuda':null;
   const exact=explicit||entries.get(special||(typeof source==='string'&&source.toLowerCase()));
   if(!exact&&!pattern.test(value)){pattern.lastIndex=0;return;}
   pattern.lastIndex=0;
   const metrics=g.measureText(value),full=metrics.width,ratio=Math.min(1,width/Math.max(1,full));
   const left=x-(align==='left'?0:align==='right'?1:.5)*full*ratio;
   // Hit boxes live in stage coordinates, including the slanted time axis.
   // Keep the shaped line for Help so mixed-direction text retains its spacing.
   const transform=g.getTransform(),m=this.toStage?.multiply(transform);
   const line=this.help&&{value,x,y,size,align,width,font:g.font,dir:g.direction,transform};
   const push=(entry,start=left,w=full*ratio)=>{
    const o={key:entry.key,id:entry.id,x:start,y,w,h:size};
    if(m){
     const mid=start+w/2;
     o.w=Math.abs(m.a*w)+Math.abs(m.c*size);
     o.h=Math.abs(m.b*w)+Math.abs(m.d*size);
     o.x=m.a*mid+m.c*y+m.e-o.w/2;
     o.y=m.b*mid+m.d*y+m.f;
    }
    if(line)o.ink={line,start,w,whole:!!exact};
    else if(m?.b)o.underline={transform,start,y:y+size*.6,w};
    this.targets.push(o);
   };
   if(exact){push(exact);return;}
   for(const match of value.matchAll(pattern)){
    const word=match[0],entry=aliases.get(word.toLowerCase());
    if(!entry||entry.id==='seconds'&&word==='s'&&/[“"«]/u.test(value[match.index-1]))continue;
    // Mixed direction phrases can put numbers and units on the other side
    // of their logical neighbours. Use the browser's shaping when available.
    const rect=metrics.getSelectionRects?.(match.index,match.index+word.length)?.[0];
    if(rect){
     const origin=x+rect.x*ratio;
     push(entry,origin,rect.width*ratio);
    }else{
     const w=g.measureText(word).width*ratio;
     const before=g.measureText(value.slice(0,match.index)).width*ratio;
     const rtl=g.direction==='rtl'||g.direction==='inherit'&&lang==='ar';
     push(entry,left+(rtl?full*ratio-w-before:before),w);
    }
   }
  }
  highlight(g,term,active,scale){
   const {line,start,w,whole}=term.ink;
   const {transform,font,dir,align,x,y,value,size,width}=line;
   g.save();g.setTransform(transform);
   g.font=font;g.direction=dir;g.textAlign=align;g.textBaseline='middle';
   // Only lift the word itself above the shade, never the moving chart behind it.
   if(!whole){
    g.beginPath();g.rect(start-.5,y-size,w+1,size*2);g.clip();
   }
   g.fillStyle=active?copper:ice;
   g.fillText(value,x,y,width);
   g.fillStyle=active?copper:mint;
   g.fillRect(start,y+size*.6,w,Math.max(1,(active?2:1.2)*scale));
   g.restore();
  }
  contains(x,y){
   const b=this.box;
   return !!b&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h;
  }
  // The pinned card owns the pointer. Its body dismisses it and its
  // last row follows a related concept. An unpinned preview is read-only.
  cardControl(y){
   const b=this.box;
   if(!this.pin||!b)return null;
   if(b.linkY&&y>=b.linkY)return {id:'relatedTerm',cue:'row',x:b.x+6,y:b.linkY,w:b.w-12,h:b.y+b.h-b.linkY-2};
   return b.close;
  }
  // Follow the word's actual baseline, including rotated plot axes.
  termControl(term,ink,id='term-'+term.id){
   const mark=term.ink||term.underline;
   let x=term.x,y=term.y+term.h*.6,w=term.w,angle=0;
   if(mark){
    const m=this.toStage.multiply(mark.line?.transform||mark.transform);
    const baseline=mark.line?mark.line.y+mark.line.size*.6:mark.y;
    x=m.a*mark.start+m.c*baseline+m.e;
    y=m.b*mark.start+m.d*baseline+m.f;
    w=mark.w;angle=Math.atan2(m.b,m.a);
   }
   return {id,cue:'term',ink,x,y,w,h:2,angle};
  }
  covers(x,y){
   if(this.contains(x,y))return true;
   // Bridge the small gap between the hovered label and the definition.
   const b=this.box,o=this.anchor;
   if(!b||!o||this.pin)return false;
   const edge=o.y<b.y?b.y:b.y+b.h;
   const t=(y-o.y)/(edge-o.y);
   return t>=0&&t<=1&&x>=o.x-7+(b.x-o.x+7)*t&&x<=o.x+o.w+7+(b.x+b.w-o.x-o.w-7)*t;
  }
  hit(x,y){
   let best,distance=Infinity;
   for(const o of this.targets){
    const dy=Math.abs(o.y-y),dx=Math.max(0,Math.abs(o.x+o.w/2-x)-o.w/2);
    if(dy>Math.max(13,o.h*.78)||dx>Math.max(7,o.h*.34))continue;
    if(dy+dx<distance){best=o;distance=dy+dx;}
   }
   return best;
  }
  related(){
   const entry=this.words.ids.get(this.box?.related);
   if(this.pin&&entry)return {...this.pin,key:entry.key,id:entry.id,anchor:this.pin.anchor||this.pin.key};
  }
  draw(g,{pointer,touch,clicked,x,y,scale,top,bottom,left,right,now,quiet,help,avoid}){
   // Keep the path into a preview open, but let a click on the original
   // word pin it, even if the pointer already brought up its definition.
   const inPlot=(x,y)=>avoid&&x>=avoid.left&&x<=avoid.right&&y>=avoid.top&&y<=avoid.bottom;
   const bridge=!inPlot(x,y)&&!(clicked&&help);
   const held=pointer&&!touch&&!this.pin&&(bridge||this.contains(x,y))&&this.covers(x,y)&&this.targets.find(o=>
    o.key===this.anchor?.key&&Math.abs(o.y-this.anchor.y)<2&&Math.abs(o.x-this.anchor.x)<2);
   const over=held||pointer&&this.hit(x,y);
   this.follow=false;
   if(clicked&&!held){
    const b=this.box;
    if(this.pin&&b?.linkY&&x>=b.x&&x<=b.x+b.w&&y>=b.linkY&&y<=b.y+b.h){
     this.pin=this.related();this.follow=!!this.pin;
    }else if(this.pin&&b&&x>=b.x&&x<=b.x+b.w&&y>=b.y&&y<=b.y+b.h){
     // Do not activate a label underneath the close control.
     this.pin=null;
    }else this.pin=(touch||help)&&over?over:null;
    this.dismiss={x,y};
   }
   if(this.dismiss&&(!pointer||Math.hypot(this.dismiss.x-x,this.dismiss.y-y)>5*scale))this.dismiss=null;
   if(!touch&&!help&&!this.keyboard)this.pin=null;
   if(this.pin){
    // Keep a pinned definition near the same label across resize and
    // language changes, including when the user followed a related term.
    let nearest,distance=Infinity;
    for(const o of this.targets){
     if(o.key!==(this.pin.anchor||this.pin.key))continue;
     const d=Math.abs(o.x-this.pin.x)+Math.abs(o.y-this.pin.y);
     if(d<distance){nearest=o;distance=d;}
    }
    if(nearest)Object.assign(this.pin,{x:nearest.x,y:nearest.y,w:nearest.w,h:nearest.h});
   }
   const target=this.pin||(!touch&&!this.dismiss&&over);
   if(this.key!==target?.key){
    this.key=target?.key;this.born=now;
   }
   this.anchor=target;
   this.box=null;
   const age=now-this.born-(this.pin||help?0:240);
   g.save();
   for(const o of this.targets){
    const active=this.pin?o.x===this.pin.x&&o.y===this.pin.y:o===over;
    if(help&&o.ink){this.highlight(g,o,active,scale);continue;}
    // A definition is a dotted underline. Solid lines indicate selection.
    g.save();
    g.strokeStyle=active?'#f3f8fc':help?'#cedae5ba':'#adc2cd88';
    g.lineWidth=Math.max(.85,scale*(active?1.4:.85));
    if(!active)g.setLineDash([1.4*scale,2.4*scale]);
    const mark=o.underline;
    if(mark)g.setTransform(mark.transform);
    const x=mark?.start??o.x,y=mark?.y??o.y+o.h*.6;
    g.beginPath();g.moveTo(x,y);g.lineTo(x+(mark?.w??o.w),y);g.stroke();g.restore();
    if(o.progress!=null){
     g.fillStyle=copper;g.fillRect(o.x,o.y+o.h*.6,o.w*o.progress,Math.max(1.2,scale*1.55));
    }
   }
   g.restore();
   if(!target)return false;
   if(age<0)return true;
   const {entries,ids,lang,labels}=this.words,entry=entries.get(target.key);
   if(!entry)return false;
   const {id,title,description,diagram:type}=entry;
   const pair=this.pin&&ids.get(entry.related),rtl=lang==='ar',height=bottom-top;
   const u=Math.max(.9,Math.min(scale,Math.max(1,height/350)));
   const protect=inPlot(target.x+target.w/2,target.y),gap=9*u;
   const room=protect?avoid.left-left-gap:0;
   const beside=room>=200*u&&height>=240;
   const w=Math.min(beside?room:right-left,(height<240?534:height<330?436:348)*u);
   const padding=14*u,font=Math.max(13,14*u),spacing=font*(lang==='hi'||rtl?1.53:1.37);
   const inner=w-2*padding,buttonH=Math.max(34,33*u);
   const bodyFont='500 '+font+'px DM, sans-serif';
   const titleFont='600 '+18*u+'px Space, DM, sans-serif';
   const linkFont='600 '+Math.max(12,13*u)+'px DM, sans-serif';
   const captionSize=Math.max(10.5,11*u),captionFont='500 '+captionSize+'px DM,sans-serif';
   const side=rtl?w-padding:padding;
   g.save();g.textBaseline='middle';g.textAlign=rtl?'right':'left';g.direction=rtl?'rtl':'ltr';
   let layout=this.layout;
   if(!layout||layout.entry!==entry||layout.u!==u||layout.w!==w||layout.pinned!==!!this.pin){
    g.font=bodyFont;const lines=wrap(g,description,inner,lang);
    g.font=titleFont;const heads=wrap(g,title,inner-(this.pin?24*u:0),lang);
    const titleWidth=g.measureText(title).width;
    g.font=captionFont;
    const example=type&&titleWidth+g.measureText(labels[11]).width+(this.pin?44:14)*u<inner;
    g.font=linkFont;
    const links=pair?wrap(g,pair.title,inner-28*u,lang):[];
    layout=this.layout={entry,u,w,pinned:!!this.pin,lines,heads,example,links,scales:diagramScales(type)};
   }
   const {heads,lines,example,links,scales}=layout;
   const bodyY=46*u+(heads.length-1)*22*u;
   const textEnd=bodyY+(lines.length-.5)*spacing+10*u;
   const besideLabel=Math.max(target.y-top,bottom-target.y)-target.h*.7-10*u;
   const outsidePlot=protect&&!beside?Math.max(avoid.top-top,bottom-avoid.bottom)-gap:besideLabel;
   const linkH=links.length?buttonH+(links.length-1)*spacing:0;
   const body=textEnd+linkH;
   const scaleH=scales?17*u:0;
   // A pinned example can cover the plot on a small screen. Leave the
   // live bands accessible on hover and whenever the diagram fits outside.
   const compactFFT=type==='fft'&&this.pin&&outsidePlot-body<105*u;
   const half=compactFFT?Math.max(besideLabel,outsidePlot):outsidePlot;
   const art=type?Math.min((type==='fft'?130:80)*u+scaleH,half-body):0;
   const showArt=art>=58*u,h=body+(showArt?art:0);
   const X=beside?avoid.left-w-gap:Math.max(left,Math.min(right-w,target.x+target.w/2-w/2));
   const above=target.y-top>bottom-target.y;
   let Y=Math.max(top,Math.min(bottom-h,target.y+(above?-1:1)*(target.h*.7+9*u)-(above?h:0)));
   if(protect&&!beside){
    if(bottom-avoid.bottom>=h+gap)Y=avoid.bottom+gap;
    else if(avoid.top-top>=h+gap)Y=avoid.top-h-gap;
   }
   const progress=quiet?1:Math.min(1,age/175);
   this.box={id,band:entry.band,key:entry.key,x:X,y:Y,w,h,title,description,diagram:showArt?type:null,scales:showArt?scales:'',
    related:pair?.id,linkY:linkH?Y+h-linkH:null};
   g.globalAlpha=1-(1-progress)**3;
   g.translate(X,Y+(above?1:-1)*(1-progress)**2*7*u);
   g.shadowBlur=18*u;g.shadowColor='#000a';g.fillStyle='#0c202b';
   g.beginPath();g.roundRect(0,0,w,h,12*u);g.fill();g.shadowBlur=0;
   g.strokeStyle=help?'#609d99':'#477078';g.lineWidth=1;g.stroke();
   g.fillStyle=ice;g.font=bodyFont;
   lines.forEach((line,i)=>g.fillText(line,side,bodyY+i*spacing));
   g.font=titleFont;g.fillStyle=mint;
   heads.forEach((line,i)=>g.fillText(line,side,(21+i*22)*u));
   g.textAlign=rtl?'left':'right';
   if(this.pin){
    const cx=rtl?padding+6*u:w-padding-6*u;
    this.box.close={id:'closeTerm',x:X+cx-11*u,y:Y+9*u,w:22*u,h:22*u};
    g.fillStyle=ice;g.fillText('×',rtl?padding:w-padding,20*u);
   }
   if(linkH){
    g.fillStyle=dim;g.fillRect(padding,h-linkH,inner,1);
    g.fillStyle=mint;g.font=linkFont;
    g.fillText(rtl?'←':'→',rtl?padding:w-padding,h-linkH+buttonH/2);
    g.textAlign=rtl?'right':'left';
    links.forEach((line,i)=>g.fillText(line,side,h-linkH+buttonH/2+i*spacing));
   }
   if(showArt){
    g.font=captionFont;
    if(example){
     g.fillStyle='#a5c2cd';g.textAlign=rtl?'left':'right';
     const inset=padding+(this.pin?25*u:0);
     g.fillText(labels[11],rtl?inset:w-inset,21*u);
    }
    g.translate(padding,textEnd-2*u);g.direction='ltr';
    const period=type==='fft'?5600:2600;
    const still=type==='fft'?.5:.74;
    diagram(g,type,quiet?still:(age%period)/period,inner,art-11*u-scaleH,labels,captionSize);
    if(scales){
     g.fillStyle='#a5c2cd';g.textAlign='center';g.direction=rtl?'rtl':'ltr';
     g.fillText(scales,inner/2,art-12*u,inner);
    }
   }
   g.restore();
   return age<175||(!quiet&&showArt);
  }
 }
 window.RepriseGuide=Guide;
})();
