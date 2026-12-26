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
    theory: ["Um preset vazio começa com a tela preta. A onda principal desenha o sinal de áudio.","An empty preset starts with a black screen. The main waveform draws the audio signal.","空预设的画面起初是黑色的。主波形用来绘制音频信号。","खाली प्रीसेट में शुरू में स्क्रीन काली होती है। मुख्य तरंग ऑडियो सिग्नल को दिखाती है।","Un preset vacío empieza con la pantalla en negro. La onda principal dibuja la señal de audio.","تبدأ الشاشة سوداء مع الإعداد المسبق الفارغ. ترسم الموجة الرئيسية إشارة الصوت."],
    goal: ["Aumente wave_a para mostrar a onda. Use wave_mode = 7 e ajuste a cor para ver uma linha verde acompanhar o áudio do gerador.","Raise wave_a to show the waveform. Set wave_mode = 7 and adjust the color so a green line follows the generated audio.","调高 wave_a 以显示波形。设置 wave_mode = 7 并调整颜色，让绿色线条随生成的音频变化。","तरंग दिखाने के लिए wave_a बढ़ाएँ। wave_mode = 7 रखें और रंग ऐसा चुनें कि जनरेटर की ध्वनि के साथ हरी रेखा हिले।","Aumenta wave_a para ver la onda. Usa wave_mode = 7 y ajusta el color para que una línea verde siga el audio del generador.","ارفع wave_a لإظهار الموجة. اضبط \u2066wave_mode = 7\u2069 وعدّل اللون ليتحرك خط أخضر مع الصوت المولّد."],
    start:emptyPreset, solve:p=>patch(p,{baseVals:{...p.baseVals,wave_a:1,wave_mode:7,wave_r:.3,wave_g:1,wave_b:.2}}), address:{tab:'base'}
  },
  {
    title: ["Duração dos rastros","Trail length","拖影长度","लकीर की लंबाई","Duración de las estelas","طول الأثر"],
    theory: ["A cada quadro, o shader Warp padrão multiplica o brilho da imagem anterior por decay.","On each frame, the default Warp shader multiplies the previous image’s brightness by decay.","默认的 Warp 着色器在每一帧都将上一帧的亮度乘以 decay。","हर फ़्रेम में डिफ़ॉल्ट Warp शेडर पिछली छवि की चमक को decay से गुणा करता है।","En cada fotograma, el shader Warp predeterminado multiplica el brillo de la imagen anterior por decay.","في كل إطار، يضرب مظلّل Warp الافتراضي سطوع الصورة السابقة في قيمة decay."],
    goal: ["Aumente decay para 0.985 e veja como muda o comprimento do rastro do ponto.","Raise decay to 0.985 and see how the length of the dot’s trail changes.","将 decay 调高到 0.985，观察圆点的拖影长度如何变化。","decay को बढ़ाकर 0.985 करें और देखें कि बिंदु की लकीर की लंबाई कैसे बदलती है।","Aumenta decay a 0.985 y observa cómo cambia la longitud de la estela del punto.","ارفع decay إلى 0.985 وراقب كيف يتغيّر طول الأثر الذي تتركه النقطة."],
    start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,decay:.985}}), address:{tab:'base'}
  },
  {
    title: ["Zoom e feedback","Zoom and feedback","缩放与反馈","ज़ूम और फ़ीडबैक","Zoom y realimentación","التكبير والتغذية الراجعة"],
    theory: ["Quando zoom é maior que 1, a imagem anterior se expande a cada quadro.","When zoom is greater than 1, the previous image expands with every frame.","当 zoom 大于 1 时，上一帧的画面会逐帧放大。","जब zoom का मान 1 से ज़्यादा होता है, तो हर फ़्रेम में पिछली छवि फैलती है।","Cuando zoom es mayor que 1, la imagen anterior se expande en cada fotograma.","عندما تتجاوز قيمة zoom العدد 1، تتّسع الصورة السابقة مع كل إطار."],
    goal: ["Faça o rastro se expandir enquanto o ponto continua em órbita.","Make the trail spread outward while the dot stays in orbit.","让圆点保持绕行，同时使拖影向外扩散。","बिंदु को कक्षा में घूमते रहने दें और उसकी लकीर को बाहर की ओर फैलाएँ।","Haz que la estela se expanda sin que el punto salga de su órbita.","اجعل الأثر يتمدّد إلى الخارج بينما تواصل النقطة دورانها في مدارها."],
    start:moving, solve:p=>patch(p,{baseVals:{...p.baseVals,zoom:1.035,decay:.975}}), address:{tab:'base'}
  },
  {
    title: ["Rotação e deslocamento","Rotation and offset","旋转与平移","घुमाव और खिसकाव","Rotación y desplazamiento","الدوران والإزاحة"],
    theory: ["rot gira a imagem anterior. dx e dy deslocam o ponto de amostragem.","rot rotates the previous image. dx and dy shift the sampling point.","rot 旋转上一帧画面，dx 和 dy 平移采样点。","rot पिछली छवि को घुमाता है। dx और dy सैंपल लेने की जगह बदलते हैं।","rot gira la imagen anterior. dx y dy desplazan el punto de muestreo.","يدير rot الصورة السابقة، ويزيح dx وdy نقطة أخذ العيّنة."],
    goal: ["Use rot e dx para criar uma espiral deslocada para o lado.","Use rot and dx to shift a spiral to one side.","用 rot 和 dx 画出偏向一侧的螺旋线。","rot और dx से एक तरफ़ खिसकी हुई सर्पिल आकृति बनाएँ।","Usa rot y dx para crear una espiral desplazada hacia un lado.","استخدم rot وdx لرسم شكل حلزوني مائل إلى أحد الجانبين."],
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
    goal: ["Distribua os pontos na horizontal e use value1 para ajustar a altura de cada um.","Spread the points horizontally and use value1 to set each point’s height.","将各点横向排开，并用 value1 控制每个点的高度。","बिंदुओं को क्षैतिज दिशा में फैलाएँ और value1 से हर बिंदु की ऊँचाई तय करें।","Distribuye los puntos en horizontal y usa value1 para ajustar la altura de cada uno.","وزّع النقاط أفقيًا واضبط ارتفاع كل نقطة باستخدام value1."],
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
    goal: ["Faça o raio crescer com bass. Depois, troque bass por bass_att e compare a resposta suavizada.","Make the radius grow with bass. Then swap bass for bass_att and compare the smoother response.","让半径随 bass 增大，再把 bass 换成 bass_att，比较平滑处理后的变化。","bass के साथ त्रिज्या बढ़ाएँ। फिर bass की जगह bass_att लगाकर देखें कि बदलाव कितना सहज हुआ।","Haz que el radio crezca con bass. Luego cambia bass por bass_att y compara la respuesta suavizada.","اجعل نصف القطر يزداد مع bass. ثم جرّب bass_att بدلًا من bass وقارن الاستجابة بعد التنعيم."],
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
