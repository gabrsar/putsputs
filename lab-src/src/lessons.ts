import { getLocale, translate, type Locale } from './i18n';
import { emptyPreset, type Preset, type Address } from './preset';

const dot = (): Preset => {
  const p = emptyPreset();
  p.shapes[0].baseVals = { enabled: 1, sides: 32, x: .64, y: .5, rad: .045, r: .45, g: 1, b: .15, a: .9, r2: .08, g2: .4, b2: .16, a2: .5 };
  return p;
};
const moving = () => {
  const p = dot();
  p.shapes[0].frame_eqs_eel = 'x = 0.5 + 0.23 * cos(time * 2);\ny = 0.5 + 0.23 * sin(time * 2);';
  return p;
};
function patch(preset: Preset, update: Partial<Preset>) { return { ...preset, ...update }; }
type Lesson = { title: string; theory: string; goal: string; start: () => Preset; solve: (p: Preset) => Preset; address: Address };

type Text = readonly [string, string, string, string, string, string];
type LessonSource = Pick<Lesson, 'start' | 'solve' | 'address'> & {title: Text; theory: Text; goal: Text};
// Text order follows locales in i18n.ts. Executable presets are shared by every locale.
const definitions: LessonSource[] = [
  {
    title: ["Parâmetros base","Base parameters","基础参数","बुनियादी पैरामीटर","Parámetros base","المعاملات الأساسية"],
    theory: [
      "O preset vazio abre com a tela preta porque a forma de onda está invisível. Ao carregar o preset inicial, o editor abre direto em Parâmetros base.",
      "The starter preset opens to a black preview because its waveform is hidden. Loading it takes you straight to Base parameters.",
      "初始预设隐藏了波形，所以预览是黑的。加载初始预设后，编辑器会直接打开「基础参数」。",
      "शुरुआती प्रीसेट में तरंग दिखाई नहीं देती, इसलिए प्रीव्यू काला है। प्रीसेट लोड करने पर एडिटर सीधे बुनियादी पैरामीटर खोलता है।",
      "La vista previa del preset inicial está en negro porque la forma de onda está oculta. Al cargarlo, se abre la pestaña Parámetros base.",
      "تظهر المعاينة سوداء في الإعداد الأولي لأن شكل الموجة مخفي. عند تحميله، يفتح المحرّر تبويب المعاملات الأساسية مباشرةً.",
    ],
    goal: [
      "Defina wave_a = 1 para mostrar a forma de onda e wave_mode = 7 para desenhá-la como uma linha. Use wave_r = 0.3, wave_g = 1 e wave_b = 0.2 para deixar a linha verde e clique em Aplicar. Na prévia, a linha se mexe com o sinal de teste.",
      "Set wave_a = 1 to show the waveform and wave_mode = 7 to draw it as a line. For a green line, set wave_r = 0.3, wave_g = 1 and wave_b = 0.2, then choose Apply. In the preview, the line moves with the test signal.",
      "设置 wave_a = 1 让波形显示出来，再设置 wave_mode = 7 把波形画成一条线。设置 wave_r = 0.3、wave_g = 1、wave_b = 0.2 将线条调成绿色，然后点击「应用」。预览中的线条会随测试信号起伏。",
      "तरंग दिखाने के लिए wave_a = 1 रखें और उसे रेखा की तरह दिखाने के लिए wave_mode = 7 रखें। हरी रेखा के लिए wave_r = 0.3, wave_g = 1 और wave_b = 0.2 रखें। फिर लागू करें चुनें। प्रीव्यू में रेखा टेस्ट सिग्नल के साथ हिलेगी।",
      "Pon wave_a = 1 para mostrar la forma de onda y wave_mode = 7 para dibujarla como una línea. Para que la línea sea verde, pon wave_r = 0.3, wave_g = 1 y wave_b = 0.2. Luego pulsa Aplicar. En la vista previa, la línea se mueve con la señal de prueba.",
      "اضبط wave_a = 1 لإظهار شكل الموجة، ثم اضبط wave_mode = 7 لرسمها على هيئة خط. لجعل الخط أخضر، اضبط wave_r = 0.3 وwave_g = 1 وwave_b = 0.2، ثم اختر «تطبيق». سترى الخط يتحرّك مع إشارة الاختبار في المعاينة.",
    ],
    start:emptyPreset, solve:p=>patch(p,{baseVals:{...p.baseVals,wave_a:1,wave_mode:7,wave_r:.3,wave_g:1,wave_b:.2}}), address:{tab:'base'}
  },
  {
    title: ["Duração dos rastros","Trail length","拖影长度","लकीर की लंबाई","Duración de las estelas","طول الأثر"],
    theory: [
      "A cada quadro, o shader Warp multiplica o brilho da imagem anterior por decay. Quanto mais perto de 1, mais devagar a imagem some.",
      "Each frame, the Warp shader multiplies the brightness of the previous frame by decay. The closer decay is to 1, the more slowly the image fades.",
      "每一帧，Warp 着色器都会用 decay 乘以上一帧画面的亮度。decay 越接近 1，画面消退得越慢。",
      "हर फ़्रेम में Warp शेडर पिछली छवि की चमक को decay से गुणा करता है। decay का मान 1 के जितना करीब होगा, छवि उतनी धीरे फीकी पड़ेगी।",
      "En cada fotograma, el shader Warp multiplica el brillo del fotograma anterior por decay. Cuanto más se acerca decay a 1, más tarda la imagen en desvanecerse.",
      "يضرب مظلّل Warp سطوع الإطار السابق في قيمة decay عند كل إطار. كلما اقتربت القيمة من 1، تلاشت الصورة ببطء أكبر.",
    ],
    goal: [
      "Em Parâmetros base, mude para decay = 0.985 e aplique. Compare com a prévia inicial. O ponto continua em órbita e deixa um rastro mais longo.",
      "In Base parameters, set decay = 0.985 and choose Apply. Compare with the starting preview. The dot keeps orbiting and leaves a longer trail.",
      "在「基础参数」中设置 decay = 0.985，然后点击「应用」。对比初始预览。圆点仍在绕行，但拖影更长。",
      "बुनियादी पैरामीटर में decay = 0.985 रखें और लागू करें चुनें। शुरुआती प्रीव्यू से तुलना करें। बिंदु पहले की तरह घूमता है और उसके पीछे लंबी लकीर छूटती है।",
      "En Parámetros base, pon decay = 0.985 y pulsa Aplicar. Compara el resultado con la vista previa inicial. El punto sigue en órbita y deja una estela más larga.",
      "في «المعاملات الأساسية»، اضبط decay = 0.985 واختر «تطبيق». قارن النتيجة بالمعاينة الأولى. ستواصل النقطة دورانها وتترك أثرًا أطول.",
    ],
    start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,decay:.985}}), address:{tab:'base'}
  },
  {
    title: ["Zoom e feedback","Zoom and feedback","缩放与反馈","ज़ूम और फ़ीडबैक","Zoom y realimentación","التكبير والتغذية الراجعة"],
    theory: ["Quando zoom é maior que 1, a imagem anterior se expande a cada quadro.","When zoom is greater than 1, the previous image expands with every frame.","当 zoom 大于 1 时，上一帧的画面会逐帧放大。","जब zoom का मान 1 से ज़्यादा होता है, तो हर फ़्रेम में पिछली छवि फैलती है।","Cuando zoom es mayor que 1, la imagen anterior se expande en cada fotograma.","عندما تتجاوز قيمة zoom العدد 1، تتّسع الصورة السابقة مع كل إطار."],
    goal: [
      "Em Parâmetros base, experimente zoom = 1.035 e decay = 0.975. Depois de aplicar, veja o rastro se abrir para fora enquanto o ponto continua na mesma órbita.",
      "In Base parameters, try zoom = 1.035 and decay = 0.975. Apply the changes and watch the trail spread outward while the dot stays in the same orbit.",
      "在「基础参数」中试试 zoom = 1.035 和 decay = 0.975。应用后，观察拖影向外扩散，而圆点仍沿原来的轨道绕行。",
      "बुनियादी पैरामीटर में zoom = 1.035 और decay = 0.975 आज़माएँ। बदलाव लागू करें और देखें कि लकीर बाहर की ओर फैलती है, जबकि बिंदु उसी रास्ते पर घूमता रहता है।",
      "En Parámetros base, prueba zoom = 1.035 y decay = 0.975. Aplica los cambios y observa cómo la estela se abre hacia fuera mientras el punto sigue en la misma órbita.",
      "في «المعاملات الأساسية»، جرّب zoom = 1.035 وdecay = 0.975. طبّق التغييرات وراقب الأثر وهو يمتدّ إلى الخارج بينما تواصل النقطة دورانها في المدار نفسه.",
    ],
    start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,zoom:1.035,decay:.975}}), address:{tab:'base'}
  },
  {
    title: ["Rotação e deslocamento","Rotation and offset","旋转与平移","घुमाव और खिसकाव","Rotación y desplazamiento","الدوران والإزاحة"],
    theory: ["rot gira a imagem anterior. dx e dy deslocam o ponto de amostragem.","rot rotates the previous image. dx and dy shift the sampling point.","rot 旋转上一帧画面，dx 和 dy 平移采样点。","rot पिछली छवि को घुमाता है। dx और dy सैंपल लेने की जगह बदलते हैं।","rot gira la imagen anterior. dx y dy desplazan el punto de muestreo.","يدير rot الصورة السابقة، ويزيح dx وdy نقطة أخذ العيّنة."],
    goal: [
      "Ajuste rot até o rastro virar uma espiral. Depois mexa em dx e veja como a espiral se desloca para o lado.",
      "Adjust rot until the trail curls into a spiral. Then change dx and watch the spiral shift sideways.",
      "调整 rot，让拖影卷成螺旋。再改变 dx，看看螺旋怎样向一侧偏移。",
      "rot बदलें, जब तक लकीर सर्पिल न बन जाए। फिर dx बदलकर देखें कि सर्पिल एक तरफ़ कैसे खिसकता है।",
      "Ajusta rot hasta que la estela forme una espiral. Luego cambia dx y fíjate en cómo la espiral se desplaza hacia un lado.",
      "عدّل rot حتى يلتفّ الأثر في شكل حلزوني. ثم غيّر dx وراقب كيف ينزاح الشكل إلى أحد الجانبين.",
    ],
    start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,rot:.036,dx:.008,decay:.98}}), address:{tab:'base'}
  },
  {
    title: ["Formas personalizadas","Custom shapes","自定义形状","कस्टम आकृतियाँ","Formas personalizadas","الأشكال المخصصة"],
    theory: ["Em cada espaço, você pode desenhar um polígono e escolher cores para o centro, as bordas e o contorno.","Each slot draws a polygon with separate colors for the center, edges and outline.","每个槽位都可以绘制一个多边形，分别设置中心、边缘和轮廓的颜色。","हर स्लॉट में एक बहुभुज बनता है। उसके केंद्र, किनारों और बाहरी रेखा के रंग अलग-अलग चुन सकते हैं।","En cada espacio puedes dibujar un polígono y elegir colores para el centro, los bordes y el contorno.","يمكنك رسم مضلّع في كل خانة واختيار ألوان مختلفة للمركز والحواف والإطار."],
    goal: ["Ative uma forma e crie um hexágono grande com contorno e preenchimento semitransparentes.","Enable a shape and draw a large hexagon with a translucent outline and fill.","启用一个形状，画一个大六边形，让轮廓和填充都呈半透明。","एक आकृति चालू करें और बड़ा षट्भुज बनाएँ। उसकी रूपरेखा और अंदर का रंग अर्धपारदर्शी रखें।","Activa una forma y dibuja un hexágono grande con contorno y relleno semitransparentes.","فعّل أحد الأشكال وارسم سداسيًا كبيرًا بإطار وتعبئة شبه شفّافين."],
    start:emptyPreset, solve:p=>{p.shapes[0].baseVals={enabled:1,sides:6,rad:.26,r:.2,g:.8,b:.2,a:.45,border_a:.8};return p;}, address:{tab:'shapes',slot:0,part:'base'}
  },
  {
    title: ["Ondas e osciloscópios","Waves and oscilloscopes","波形与示波器","तरंगें और ऑसिलोस्कोप","Ondas y osciloscopios","الموجات وراسمات الإشارة"],
    theory: ["Em cada ponto, sample indica a posição na onda. value1 e value2 trazem as amostras dos canais esquerdo e direito.","At each point, sample gives the position along the wave. value1 and value2 hold the left and right channel samples.","对每个点，sample 表示它在波形中的位置。value1 和 value2 分别是左右声道的采样值。","हर बिंदु पर sample तरंग में उसकी जगह बताता है। value1 और value2 में बाएँ और दाएँ चैनल के सैंपल होते हैं।","En cada punto, sample indica la posición en la onda. value1 y value2 contienen las muestras de los canales izquierdo y derecho.","تحدّد sample موضع كل نقطة على الموجة. وتحمل value1 وvalue2 عيّنتي القناتين اليسرى واليمنى."],
    goal: [
      "Nas equações por ponto, use sample para distribuir os pontos na horizontal e value1 para definir a altura de cada um. Na prévia, veja a forma de onda se mexer com o canal esquerdo.",
      "In the per-point equations, use sample to space the points horizontally and value1 to set their height. In the preview, watch the waveform move with the left channel.",
      "在逐点方程中，用 sample 横向排开各点，用 value1 设置各点的高度。应用后，观察预览中的波形如何随左声道信号变化。",
      "हर बिंदु के समीकरणों में sample से बिंदुओं को आड़ा फैलाएँ और value1 से उनकी ऊँचाई तय करें। प्रीव्यू में देखें कि तरंग बाएँ चैनल के साथ कैसे बदलती है।",
      "En las ecuaciones por punto, usa sample para repartir los puntos en horizontal y value1 para fijar su altura. En la vista previa, fíjate en cómo cambia la forma de onda con el canal izquierdo.",
      "في معادلات النقاط، استخدم sample لتوزيع النقاط أفقيًا وvalue1 لتحديد ارتفاعها. راقب شكل الموجة في المعاينة وهو يتحرّك مع إشارة القناة اليسرى.",
    ],
    start:()=>{const p=emptyPreset();p.waves[0].baseVals={enabled:1,samples:256,r:.5,g:1,b:.15,a:1};return p;}, solve:p=>{p.waves[0].point_eqs_eel='x = 0.12 + sample * 0.76;\ny = 0.5 + value1 * 0.4;';return p;}, address:{tab:'waves',slot:0,part:'point'}
  },
  {
    title: ["Funções trigonométricas","Trigonometric functions","三角函数","त्रिकोणमितीय फलन","Funciones trigonométricas","الدوال المثلثية"],
    theory: ["Use o cosseno para x e o seno para y com o mesmo ângulo para traçar uma órbita circular.","Use cosine for x and sine for y with the same angle to trace a circle.","用同一角度的余弦值表示 x、正弦值表示 y，就能画出圆形轨迹。","एक ही कोण के लिए x में कोज्या और y में ज्या का मान लें। इससे वृत्त बनता है।","Usa el coseno para x y el seno para y con el mismo ángulo para trazar una órbita circular.","استخدم جيب التمام للإحداثي x والجيب للإحداثي y للزاوية نفسها لرسم مدار دائري."],
    goal: ["Faça o ponto girar em torno do centro da tela.","Make the dot orbit the center of the screen.","让圆点绕屏幕中心旋转。","बिंदु को स्क्रीन के केंद्र के चारों ओर घुमाएँ।","Haz que el punto gire alrededor del centro de la pantalla.","اجعل النقطة تدور حول مركز الشاشة."],
    start:dot, solve:()=>moving(), address:{tab:'shapes',slot:0,part:'frame'}
  },
  {
    title: ["Coordenadas polares","Polar coordinates","极坐标","ध्रुवीय निर्देशांक","Coordenadas polares","الإحداثيات القطبية"],
    theory: ["Na malha, rad mede a distância ao centro e ang indica o ângulo.","On the mesh, rad gives the distance from the center and ang gives the angle.","在网格中，rad 表示到中心的距离，ang 表示角度。","मेश में rad केंद्र से दूरी और ang कोण बताता है।","En la malla, rad mide la distancia al centro y ang indica el ángulo.","في الشبكة، تقيس rad المسافة من المركز وتحدّد ang الزاوية."],
    goal: ["Varie zoom com o ângulo para deformar a imagem em seis direções.","Vary zoom with the angle to warp the image in six directions.","让 zoom 随角度变化，使画面向六个方向扭曲。","कोण के साथ zoom बदलें ताकि छवि छह दिशाओं में मुड़े।","Varía zoom según el ángulo para deformar la imagen en seis direcciones.","غيّر zoom حسب الزاوية لتشويه الصورة في ستة اتجاهات."],
    start:moving, solve:p=>patch(p,{pixel_eqs_eel:'zoom = 1.02 + 0.035 * sin(ang * 6) * rad;'}), address:{tab:'pixel'}
  },
  {
    title: ["Equações por quadro","Per-frame equations","逐帧方程","हर फ़्रेम के समीकरण","Ecuaciones por fotograma","معادلات كل إطار"],
    theory: ["As equações por quadro calculam uma transformação de base para a imagem inteira a cada atualização.","Per-frame equations calculate a base transformation for the whole image on each update.","每次更新时，逐帧方程为整幅画面计算一次基础变换。","हर अपडेट पर ये समीकरण पूरी छवि के लिए एक बुनियादी रूपांतरण की गणना करते हैं।","Estas ecuaciones calculan una transformación base para toda la imagen en cada actualización.","تحسب هذه المعادلات تحويلًا أساسيًا للصورة بأكملها عند كل تحديث."],
    goal: ["Faça a rotação mudar de sentido suavemente ao longo do tempo.","Make the rotation smoothly reverse direction over time.","让旋转方向随时间平滑地来回切换。","समय के साथ घुमाव की दिशा धीरे-धीरे बदलें।","Haz que la rotación cambie de sentido suavemente con el tiempo.","اجعل اتجاه الدوران ينعكس بسلاسة مع مرور الوقت."],
    start:moving, solve:p=>patch(p,{frame_eqs_eel:'rot = 0.035 * sin(time);\ndecay = 0.975;'}), address:{tab:'frame'}
  },
  {
    title: ["Equações por pixel","Per-pixel equations","逐像素方程","हर पिक्सेल के समीकरण","Ecuaciones por píxel","معادلات كل بكسل"],
    theory: ["O MilkDrop interpola os valores dos vértices da malha para decidir onde ler cada pixel da imagem anterior.","MilkDrop interpolates values between mesh vertices to decide where to sample the previous image for each pixel.","MilkDrop 在网格顶点之间插值，确定每个像素在上一帧画面中的采样位置。","MilkDrop मेश के शीर्षों के बीच के मान निकालकर तय करता है कि हर पिक्सेल के लिए पिछली छवि में कहाँ से सैंपल लेना है।","MilkDrop interpola los valores de los vértices de la malla para decidir dónde tomar cada muestra de la imagen anterior.","يحسب MilkDrop القيم بين رؤوس الشبكة بالاستيفاء لتحديد موضع أخذ العيّنة من الصورة السابقة لكل بكسل."],
    goal: ["Use a distância ao centro para que os rastros mais afastados girem mais.","Use the distance from the center to increase rotation along the outer trails.","利用到中心的距离，让外侧的拖影旋转得更多。","केंद्र से दूरी के हिसाब से बाहर की लकीरों को ज़्यादा घुमाएँ।","Usa la distancia al centro para que las estelas exteriores giren más.","استخدم المسافة من المركز لزيادة دوران الآثار الأبعد عنه."],
    start:moving, solve:p=>patch(p,{pixel_eqs_eel:'rot = 0.1 * rad;\nzoom = 1.025;',baseVals:{...p.baseVals,decay:.98}}), address:{tab:'pixel'}
  },
  {
    title: ["Variáveis persistentes","Persistent variables","持久变量","स्थायी वैरिएबल","Variables persistentes","المتغيّرات المستمرة"],
    theory: ["Uma variável que você cria pode acumular valores entre quadros. Use q1 para repassar o resultado à forma.","A variable you create can accumulate values across frames. Use q1 to pass the result to the shape.","自定义变量可以跨帧累加数值。用 q1 把结果传给形状。","आपका बनाया वैरिएबल कई फ़्रेम में मान जोड़ सकता है। नतीजा आकृति तक पहुँचाने के लिए q1 का इस्तेमाल करें।","Una variable propia puede acumular valores entre fotogramas. Usa q1 para pasar el resultado a la forma.","يمكن لمتغيّر تنشئه أن يجمع القيم عبر الإطارات. استخدم q1 لتمرير النتيجة إلى الشكل."],
    goal: ["Aumente fase a cada quadro e copie o valor para q1 para mover a forma.","Increase fase on each frame and copy its value to q1 to move the shape.","每帧递增 fase，并将它的值复制到 q1 来移动形状。","हर फ़्रेम में fase का मान बढ़ाएँ और आकृति को हिलाने के लिए वह मान q1 में कॉपी करें।","Incrementa fase en cada fotograma y copia su valor en q1 para mover la forma.","زد قيمة fase في كل إطار وانسخها إلى q1 لتحريك الشكل."],
    start:()=>patch(dot(),{init_eqs_eel:'fase = 0;'}), solve:p=>{p.frame_eqs_eel='fase = fase + 0.05;\nq1 = fase;';p.shapes[0].frame_eqs_eel='x = 0.5 + 0.2 * cos(q1);\ny = 0.5 + 0.2 * sin(q1);';return p;}, address:{tab:'frame'}
  },
  {
    title: ["Reação ao áudio","Reacting to audio","音频响应","ऑडियो पर प्रतिक्रिया","Reacción al audio","التفاعل مع الصوت"],
    theory: ["Os níveis de áudio são relativos à média. No modo manual, você pode repetir o mesmo sinal.","Audio levels are relative to an average. Manual mode lets you repeat the same signal.","音频电平是相对于平均值计算的。手动模式可以重复同一信号。","ऑडियो के स्तर औसत के सापेक्ष होते हैं। मैन्युअल मोड में आप वही सिग्नल दोहरा सकते हैं।","Los niveles de audio se miden respecto a la media. El modo manual te permite repetir la misma señal.","تُقاس مستويات الصوت بالنسبة إلى المتوسّط. يتيح لك الوضع اليدوي تكرار الإشارة نفسها."],
    goal: [
      "Nas equações por quadro da forma, use bass para fazer o raio crescer com os graves. Aplique e observe o círculo. Depois troque bass por bass_att e veja como o tamanho muda com mais suavidade.",
      "In the shape’s per-frame equations, use bass to make the radius grow with the bass level. Apply and watch the circle. Then replace bass with bass_att and look for smoother changes in size.",
      "在形状的逐帧方程中，用 bass 让半径随低音增强而变大。应用后观察圆形，再把 bass 换成 bass_att，比较大小变化是否更平缓。",
      "आकृति के हर फ़्रेम के समीकरणों में bass से ऐसा करें कि बास बढ़ने पर त्रिज्या बढ़े। बदलाव लागू करें और वृत्त देखें। फिर bass की जगह bass_att रखें और देखें कि आकार अब कितनी धीरे बदलता है।",
      "En las ecuaciones por fotograma de la forma, usa bass para que el radio crezca con los graves. Aplica el cambio y observa el círculo. Luego sustituye bass por bass_att para ver cómo el tamaño cambia con más suavidad.",
      "في معادلات الشكل لكل إطار، استخدم bass ليزداد نصف القطر مع شدة التردّدات المنخفضة. طبّق التغيير وراقب الدائرة. ثم استبدل bass بـ bass_att ولاحظ كيف يتغيّر الحجم بسلاسة أكبر.",
    ],
    start:dot, solve:p=>{p.shapes[0].frame_eqs_eel='rad = 0.045 + 0.04 * min(bass, 3);';return p;}, address:{tab:'shapes',slot:0,part:'frame'}
  },
  {
    title: ["Shaders Warp e Composite","Warp and Composite shaders","Warp 和 Composite 着色器","Warp और Composite शेडर","Shaders Warp y Composite","مظلّلا Warp وComposite"],
    theory: ["Warp modifica a imagem anterior. Composite colore a imagem final depois que as formas são desenhadas.","Warp changes the previous image. Composite colors the final image after the shapes are drawn.","Warp 处理上一帧画面。绘制形状后，Composite 为最终画面着色。","Warp पिछली छवि बदलता है। आकृतियाँ बनने के बाद Composite अंतिम छवि में रंग भरता है।","Warp modifica la imagen anterior. Composite aplica color a la imagen final una vez dibujadas las formas.","يعدّل Warp الصورة السابقة. وبعد رسم الأشكال، يلوّن Composite الصورة النهائية."],
    goal: ["Recrie o Warp padrão e aplique um tom violeta só na saída.","Recreate the default Warp shader and add a violet tint only to the output.","重现默认的 Warp 着色器，只给最终输出添加紫色调。","डिफ़ॉल्ट Warp शेडर बनाएँ और सिर्फ़ आउटपुट को बैंगनी रंग दें।","Recrea el shader Warp predeterminado y aplica un tono violeta solo a la salida.","أعد إنشاء مظلّل Warp الافتراضي وأضف لمسة بنفسجية إلى الصورة النهائية فقط."],
    start:moving, solve:p=>patch(p,{warp:'shader_body {\n  ret = texture(sampler_main, uv).rgb * decay;\n}',comp:'shader_body {\n  vec3 src = texture(sampler_main, uv).rgb;\n  ret = vec3(max(src.r, src.g * 0.55), src.g * 0.35, max(src.b, src.g));\n}'}), address:{tab:'comp'}
  },
  {
    title: ["Fractais e feedback não linear","Fractals and nonlinear feedback","分形与非线性反馈","फ्रैक्टल और अरैखिक फ़ीडबैक","Fractales y realimentación no lineal","الكسيريات والتغذية الراجعة غير الخطية"],
    theory: ["Dobrar as coordenadas de amostragem cria cópias espelhadas que se repetem a cada quadro.","Folding the sampling coordinates creates mirrored copies that repeat on every frame.","折叠采样坐标会产生镜像副本，每帧都会重复。","सैंपल के निर्देशांक मोड़ने से दर्पण जैसी प्रतियाँ बनती हैं जो हर फ़्रेम में दोहराई जाती हैं।","Plegar las coordenadas de muestreo crea copias reflejadas que se repiten en cada fotograma.","يؤدّي طيّ إحداثيات أخذ العيّنات إلى إنشاء نسخ معكوسة تتكرّر في كل إطار."],
    goal: ["Dobre os dois eixos e combine duas escalas para criar ecos que se ramificam.","Fold both axes and combine two scales to create branching echoes.","沿两个轴折叠坐标，组合两种缩放比例，让残影分叉。","दोनों अक्षों पर निर्देशांक मोड़ें और दो स्केल मिलाकर शाखाओं की तरह फैलते हुए प्रतिबिंब बनाएँ।","Pliega ambos ejes y combina dos escalas para crear ecos que se ramifiquen.","اطوِ الإحداثيات على المحورين وامزج مقياسين لإنشاء أصداء متفرّعة."],
    start:moving, solve:p=>patch(p,{warp:'shader_body {\n  vec2 fold = abs(uv_orig - 0.5);\n  vec3 a = texture(sampler_main, fract(fold * 1.86 + 0.06)).rgb;\n  vec3 b = texture(sampler_main, fract(fold * 2.41 + 0.12)).rgb;\n  ret = max(a * 0.92, b * 0.74);\n}'}), address:{tab:'warp'}
  },
];

export function localLessons(locale: Locale = getLocale()): Lesson[] {
  return definitions.map(({ title, theory, goal, ...exercise }) => ({
    ...exercise,
    title: translate(title, locale),
    theory: translate(theory, locale),
    goal: translate(goal, locale),
  }));
}

export const lessons = localLessons('pt-BR');
