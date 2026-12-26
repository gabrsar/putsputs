(() => {
  'use strict';

  const languageColumns = ['en', 'zh-CN', 'hi', 'es', 'ar'];

  // Each row gives the original Portuguese, then English, Chinese, Hindi, Spanish, and Arabic.
  const messages = new Map(`
Multiplicar|Multiply|相乘|गुणा करें|Multiplicar|ضرب
Multiplica o resultado da fórmula a cada quadro.|Multiply the formula result on each frame.|逐帧乘以公式结果。|हर फ़्रेम में सूत्र के नतीजे को गुणा करें।|Multiplica el resultado de la fórmula en cada fotograma.|يضرب نتيجة المعادلة في كل إطار.
Buscar ajuste|Find a control|查找控件|कंट्रोल खोजें|Buscar ajuste|ابحث عن إعداد
Nenhum ajuste encontrado|No controls found|没有找到控件|कोई कंट्रोल नहीं मिला|No se encontraron ajustes|لم يُعثر على إعدادات
Arraste para escolher a cor. Desça para reduzir a saturação.|Drag to pick a color. Move down to reduce saturation.|拖动选色。向下拖动可降低饱和度。|रंग चुनने के लिए खींचें। संतृप्ति घटाने के लिए नीचे खींचें।|Arrastra para elegir el color. Baja para reducir la saturación.|اسحب لاختيار لون. حرّك لأسفل لتقليل التشبع.
Amplitude da órbita|Orbit sweep|环绕幅度|परिक्रमा का विस्तार|Amplitud de la órbita|مدى المدار
Em zero a câmera para de balançar. Abra o ângulo para ver o histórico de lado.|At zero, the camera stops swinging. Increase the angle for a side view of the history.|设为零时镜头停止摆动。增大角度，从侧面观察历史轨迹。|शून्य पर कैमरे का झूलना बंद होता है। इतिहास को बगल से देखने के लिए कोण बढ़ाएँ।|En cero, la cámara deja de oscilar. Abre el ángulo para ver el historial de lado.|عند الصفر تتوقف الكاميرا عن التأرجح. وسّع الزاوية لترى السجل من الجانب.
Luz no piso|Floor glow|地面光晕|फ़र्श की चमक|Luz en el suelo|وهج الأرضية
Realce o reflexo junto aos pés dos arcos sem clarear o topo. O brilho ainda acompanha o grave.|Brighten the reflections at the feet of the arches while keeping the tops unchanged. The glow still follows the bass.|增强拱脚的反光，保持顶部亮度不变。光晕仍随低音起伏。|मेहराबों के ऊपरी हिस्से को बदले बिना नीचे का प्रतिबिंब उभारें। चमक अब भी बास के साथ बदलती है।|Realza el reflejo al pie de los arcos sin aclarar la parte superior. El brillo sigue al bajo.|عزّز الانعكاس عند قواعد الأقواس من دون زيادة سطوع قممها. يظل الوهج متزامنًا مع الجهير.
Força dos vórtices|Vortex strength|涡旋强度|भँवर की ताकत|Fuerza de los vórtices|قوة الدوامات
Olhe o rastro atrás das bolas. Em zero ele perde a torção local e as bolas continuam quicando.|Watch the trail behind the balls. At zero the local swirl disappears and the balls keep bouncing.|观察球后的拖尾。设为零时局部旋涡消失，球仍继续弹跳。|गेंदों के पीछे की लकीर देखें। शून्य पर स्थानीय भँवर मिटते हैं और गेंदें उछलती रहती हैं।|Mira la estela detrás de las bolas. En cero desaparece el remolino local y las bolas siguen rebotando.|راقب الأثر خلف الكرات. عند الصفر تختفي الدوامة المحلية وتواصل الكرات الارتداد.
Luz do fundo espectral|Spectral background light|频谱背景亮度|स्पेक्ट्रम पृष्ठभूमि की रोशनी|Luz del fondo espectral|إضاءة الخلفية الطيفية
Realce os anéis atrás do cristal com o Fundo espectral ligado.|Bring out the rings behind the crystal with Spectral background enabled.|开启频谱背景后，突出水晶后面的圆环。|स्पेक्ट्रम पृष्ठभूमि चालू करके क्रिस्टल के पीछे के छल्ले उभारें।|Resalta los anillos detrás del cristal con el fondo espectral activado.|أبرز الحلقات خلف البلورة عند تشغيل الخلفية الطيفية.
Dobras das cortinas|Curtain folds|光幕褶皱|पर्दों की सिलवटें|Pliegues de las cortinas|طيات الستائر
Reflexo no lago|Lake reflection|湖面倒影|झील में प्रतिबिंब|Reflejo en el lago|انعكاس البحيرة
Aprofunde as dobras para concentrar a luz em faixas sobre a serra.|Deepen the folds to gather the light into bands over the ridge.|加深褶皱，让山上的光聚成条带。|पहाड़ी के ऊपर रोशनी की पट्टियाँ बनाने के लिए सिलवटें गहरी करें।|Acentúa los pliegues para concentrar la luz en franjas sobre la sierra.|عمّق الطيات لتجميع الضوء في شرائط فوق الجبال.
Ilumina o reflexo abaixo da serra sem clarear o céu.|Brightens the reflection below the ridge without brightening the sky.|提亮山下的倒影，保持天空亮度不变。|आकाश की चमक बदले बिना पहाड़ी के नीचे का प्रतिबिंब चमकाता है।|Ilumina el reflejo bajo la sierra sin aclarar el cielo.|يزيد سطوع الانعكاس تحت الجبال من دون تغيير سطوع السماء.
Inverter o giro|Reverse rotation|反转旋转方向|घुमाव उलटें|Invertir el giro|اعكس الدوران
Segure|Hold|按住|दबाकर रखें|Mantén pulsado|اضغط مطولًا
Solte para voltar ao valor anterior sem gravar o gesto.|Release to return to the previous value without saving the gesture.|松开即可恢复原值，不保存本次操作。|पुराने मान पर लौटने के लिए छोड़ें। बदलाव सहेजा नहीं जाएगा।|Suelta para recuperar el valor anterior sin guardar el gesto.|اترك الزر للرجوع إلى القيمة السابقة دون حفظ التغيير.
Somar|Add|叠加|जोड़ें|Sumar|إضافة
Fixar|Set|固定|स्थिर करें|Fijar|تثبيت
Fixado|Fixed|已固定|स्थिर|Fijado|مثبّت
Soma este valor ao resultado da fórmula a cada quadro.|Adds this value to the formula result on every frame.|将此值加到每帧的公式结果中。|हर फ़्रेम में सूत्र के नतीजे में यह मान जोड़ें।|Suma este valor al resultado de la fórmula en cada fotograma.|تُضاف هذه القيمة إلى ناتج المعادلة في كل إطار.
Use Somar para acompanhar a fórmula ou Fixar para assumir o controle.|Use Add to follow the formula or Set to override it.|用叠加保留公式变化，或用固定直接控制。|सूत्र के साथ बदलने के लिए जोड़ें चुनें या अपना मान स्थिर करें।|Usa Sumar para seguir la fórmula o Fijar para tomar el control.|اختر إضافة لمتابعة المعادلة أو تثبيت للتحكم في القيمة.
Eco|Echo|回声|प्रतिध्वनि|Eco|صدى
Distorção|Distortion|扭曲|विकृति|Distorsión|تشوّه
Posição e escala|Position and scale|位置与缩放|स्थिति और पैमाना|Posición y escala|الموضع والحجم
Rastro e luz|Trail and light|拖影与光线|लकीर और रोशनी|Estela y luz|الأثر والضوء
Expansão da espiral|Spiral expansion|螺旋扩张|सर्पिल का फैलाव|Expansión de la espiral|تمدد اللولب
Cintilação da poeira|Dust shimmer|星尘闪烁|धूल की चमक|Destello del polvo|وميض الغبار
Abre os braços da espiral nos graves depois que a malha vira poeira.|Opens the spiral arms on bass hits after the mesh turns to dust.|网格化为尘埃后，低音使旋臂展开。|जाल के धूल बनते ही बास पर सर्पिल की भुजाएँ खोलता है।|Abre los brazos de la espiral con los graves cuando la malla se hace polvo.|يفتح أذرع اللولب مع الجهير بعد أن تتحول الشبكة إلى غبار.
Aumenta as faíscas nos agudos durante a dispersão dos pontos.|Brings out sparks on high notes as the dots scatter.|光点散开时，高音会激起更多火花。|बिंदु बिखरते समय ऊँचे सुरों पर चिंगारियाँ बढ़ती हैं।|Acentúa las chispas con los agudos al dispersarse los puntos.|يزيد الشرر مع النغمات الحادة أثناء تشتت النقاط.
Restaurar|Reset|重置|रीसेट|Restablecer|إعادة ضبط
Restaurar ajustes globais|Reset global settings|重置全局设置|सभी सेटिंग रीसेट करें|Restablecer ajustes globales|إعادة ضبط الإعدادات العامة
Restaurar este visual|Reset this visual|重置此画面|इस दृश्य को रीसेट करें|Restablecer este visual|إعادة ضبط هذا المشهد
Ajustes globais restaurados|Global settings reset|全局设置已重置|सभी सेटिंग रीसेट हो गईं|Ajustes globales restablecidos|تمت إعادة ضبط الإعدادات العامة
Restaura modo, cor e som para todos os visuais. Você pode desfazer.|Reset mode, color and sound for all visuals. You can undo this.|重置所有画面的模式、颜色和声音。可撤销。|सभी दृश्यों का मोड, रंग और ध्वनि रीसेट करें। आप इसे पूर्ववत कर सकते हैं।|Restablece el modo, el color y el sonido para todos los visuales. Puedes deshacerlo.|أعد ضبط الوضع واللون والصوت لكل المشاهد. يمكنك التراجع.
Restaura apenas a variante e os ajustes deste visual. Você pode desfazer.|Reset only this visual’s variant and settings. You can undo this.|仅重置此画面的变体和设置。可撤销。|केवल इस दृश्य का रूप और सेटिंग रीसेट करें। आप इसे पूर्ववत कर सकते हैं।|Restablece solo la variante y los ajustes de este visual. Puedes deshacerlo.|أعد ضبط نمط هذا المشهد وإعداداته فقط. يمكنك التراجع.
Global|Global|全局|सभी पर|Global|عام
Modo|Mode|模式|मोड|Modo|الوضع
Faixa|Band|频段|बैंड|Banda|نطاق
Reação|Response|响应|प्रतिक्रिया|Respuesta|الاستجابة
Entrada|Input|输入|इनपुट|Entrada|الإدخال
Padrão|Default|默认|डिफ़ॉल्ट|Original|افتراضي
Restaurar padrão|Reset to default|恢复默认设置|डिफ़ॉल्ट पर लौटें|Restablecer valores|استعادة الإعدادات الافتراضية
Redimensionar painel|Resize panel|调整面板大小|पैनल का आकार बदलें|Cambiar tamaño del panel|تغيير حجم اللوحة
Visual restaurado|Visual reset|画面已重置|दृश्य रीसेट हुआ|Visual restablecido|تمت إعادة ضبط المشهد
Configurações avançadas|Advanced settings|高级设置|उन्नत सेटिंग्स|Ajustes avanzados|الإعدادات المتقدمة
Modo simples|Basic mode|简易模式|सरल मोड|Modo simple|الوضع البسيط
Volta às variantes e cores sem perder seus ajustes.|Return to variants and colors without losing your changes.|返回变体和颜色选项，保留你的调整。|बदलाव खोए बिना रूपों और रंगों पर वापस जाएँ।|Vuelve a las variantes y los colores sin perder tus ajustes.|العودة إلى الأنماط والألوان مع الاحتفاظ بتعديلاتك.
Este painel é opcional, pra quem gosta de fuçar em cada detalhe. Se só quiser curtir, pode fechar.|This optional panel is for anyone who loves to tweak every detail. Just here for the show? Feel free to close it.|这个面板是可选的，适合喜欢琢磨每个细节的人。只想欣赏画面？关掉它就好。|यह वैकल्पिक पैनल उनके लिए है जो हर बारीकी आज़माना चाहते हैं। बस मज़ा लेना है? इसे बंद कर दें।|Este panel es opcional, para quienes disfrutan ajustando cada detalle. Si solo quieres disfrutar, puedes cerrarlo.|هذه اللوحة اختيارية لمن يحب استكشاف كل التفاصيل. إذا كنت تريد الاستمتاع بالمشهد فحسب، يمكنك إغلاقها.
Quero fuçar!|Let me explore!|我要试试！|मैं आज़माना चाहता हूँ!|¡Quiero probar!|أريد التجربة!
Mantém o painel aberto para você explorar os ajustes.|Keep the panel open to explore the controls.|保持面板打开，探索各项设置。|सेटिंग्स आज़माने के लिए पैनल खुला रखें।|Mantén abierto el panel para explorar los ajustes.|أبقِ اللوحة مفتوحة لاستكشاف الإعدادات.
Fecha o painel e deixa o palco livre.|Close the panel to see the full stage.|关闭面板，查看完整舞台。|पूरा मंच देखने के लिए पैनल बंद करें।|Cierra el panel para ver todo el escenario.|أغلق اللوحة لرؤية المسرح بالكامل.
Editar visual|Edit visual|编辑视觉效果|दृश्य संपादित करें|Editar visual|تعديل المشهد
Versões|Versions|版本|संस्करण|Versiones|الإصدارات
Comparar|Compare|对比|तुलना करें|Comparar|مقارنة
Desfazer|Undo|撤销|पूर्ववत करें|Deshacer|تراجع
Refazer|Redo|重做|फिर से करें|Rehacer|إعادة
Som|Sound|声音|ध्वनि|Sonido|الصوت
Gelo|Ice|冰|बर्फ़|Hielo|الجليد
Luz|Light|光照|रोशनी|Luz|الضوء
Animação|Animation|动画|ऐनिमेशन|Animación|الحركة
Variar|Randomize|随机变化|बदलकर देखें|Variar|تنويع
Aceitável|Acceptable|可接受|स्वीकार्य|Aceptable|مقبول
Shader|Shader|着色器|शेडर|Shader|مظلّل
Renomear|Rename|重命名|नाम बदलें|Renombrar|إعادة التسمية
Nome da versão|Version name|版本名称|संस्करण का नाम|Nombre de versión|اسم الإصدار
Salva|Saved|已保存|सहेजा गया|Guardada|تم الحفظ
Sem espaço|Storage full|存储空间已满|जगह नहीं है|Sin espacio|مساحة التخزين ممتلئة
Isolar faixa|Solo band|独听频段|केवल यह बैंड|Aislar banda|عزل النطاق
Zoom da lente|Lens zoom|镜头变焦|लेंस ज़ूम|Zoom del objetivo|تقريب العدسة
Aurum Vivo|Aurum Vivo|Aurum Vivo|Aurum Vivo|Aurum Vivo|Aurum Vivo
A música corre das raízes à copa de uma árvore colossal. Arraste para olhar, WASD para voar, Q/E para descer/subir, G para seguir uma ponte e R para retomar o passeio.|Music flows from the roots to the canopy of a colossal tree. Drag to look around, WASD to fly, Q/E to descend/ascend, G to follow a bridge and R to resume the tour.|音乐从一棵参天巨树的根部流向树冠。拖动环顾四周，WASD 飞行，Q/E 下降或上升，G 沿桥飞行，R 继续游览。|संगीत एक विशाल पेड़ की जड़ों से उसकी छतरी तक बहता है। देखने के लिए खींचें, उड़ने के लिए WASD, नीचे/ऊपर जाने के लिए Q/E, पुल पर चलने के लिए G और यात्रा जारी रखने के लिए R दबाएँ।|La música fluye desde las raíces hasta la copa de un árbol colosal. Arrastra para mirar, WASD para volar, Q/E para bajar o subir, G para seguir un puente y R para reanudar el paseo.|تتدفق الموسيقى من جذور شجرة عملاقة إلى قمتها. اسحب للنظر حولك، واستخدم WASD للطيران وQ/E للهبوط والصعود وG لاتباع جسر وR لمتابعة الجولة.
Retrô · Canos 3D|Retro · 3D Pipes|复古 · 3D 管道|रेट्रो · 3D पाइप|Retro · Tuberías 3D|ريترو · أنابيب ثلاثية الأبعاد
Canos coloridos crescem no escuro. Os graves aceleram as pontas, as batidas sugerem curvas e os agudos iluminam os reflexos.|Colorful pipes grow in the dark. Bass speeds up the tips, beats encourage turns and treble brightens reflections.|彩色管道在黑暗中延伸。低音加快生长，节拍引导转弯，高音点亮反光。|अँधेरे में रंगीन पाइप बढ़ते हैं। बास गति बढ़ाता है, ताल मोड़ लाती है और ऊँचे सुर चमक बढ़ाते हैं।|Las tuberías de colores crecen en la oscuridad. Los graves aceleran las puntas, el ritmo favorece los giros y los agudos avivan los reflejos.|تنمو أنابيب ملونة في الظلام. تسرّع النغمات المنخفضة نمو الأطراف وتشجع النبضات الانعطاف وتضيء النغمات العالية الانعكاسات.
Clássico|Classic|经典|क्लासिक|Clásico|كلاسيكي
Cromado|Chrome|镀铬|क्रोम|Cromado|كروم
Crescimento|Growth|生长|वृद्धि|Crecimiento|النمو
Frequência de curvas|Turn frequency|转弯频率|मोड़ की आवृत्ति|Frecuencia de giros|تكرار الانعطاف
Ajusta a velocidade de construção dos canos.|Adjust how fast pipes grow.|调整管道生长速度。|पाइप बढ़ने की गति बदलें।|Ajusta la velocidad de crecimiento de las tuberías.|اضبط سرعة نمو الأنابيب.
Aumenta a chance de virar a cada trecho livre.|Increase the chance of turning at each open segment.|提高每段管道在空位处转弯的概率。|हर खाली खंड में मुड़ने की संभावना बढ़ाएँ।|Aumenta la probabilidad de girar en cada tramo libre.|يزيد احتمال الانعطاف عند كل مقطع متاح.
Frente de Choque|Shock Front|冲击波前|आघात तरंग का अग्रभाग|Frente de choque|جبهة الصدمة
A cada batida, uma onda de pressão esférica afasta as gotas, distorce as luzes e levanta respingos do piso molhado.|With each beat, a spherical pressure wave pushes raindrops away, distorts the lights and kicks up spray from the wet floor.|每一下节拍都会激起一道球形压力波，推开雨滴，扭曲灯光，并从湿地面溅起水雾。|हर बीट पर एक गोलाकार दबाव तरंग बूँदों को दूर धकेलती है, रोशनी को विकृत करती है और गीले फ़र्श से छींटे उठाती है।|Con cada golpe, una onda de presión esférica aparta las gotas, distorsiona las luces y levanta salpicaduras del suelo mojado.|مع كل نبضة، تدفع موجة ضغط كروية قطرات المطر بعيدًا وتشوه الأضواء وتثير الرذاذ من الأرضية المبتلة.
Força do impacto|Impact force|冲击强度|टक्कर का बल|Fuerza del impacto|قوة الصدمة
Ajusta a força com que cada batida desloca as gotas e levanta respingos.|Adjusts how strongly each beat displaces raindrops and kicks up spray.|调整每一下节拍推开雨滴和激起水雾的力度。|तय करता है कि हर बीट कितनी ताकत से बूँदों को धकेलती है और छींटे उठाती है।|Ajusta la fuerza con la que cada golpe desplaza las gotas y levanta salpicaduras.|يضبط قوة إزاحة قطرات المطر وإثارة الرذاذ عند كل نبضة.
Velocidade da onda|Wave speed|波速|तरंग की गति|Velocidad de la onda|سرعة الموجة
Ajusta a velocidade de expansão da onda de pressão.|Adjusts how fast the pressure wave expands.|调整压力波扩散的速度。|दबाव तरंग के फैलने की गति बदलता है।|Ajusta la velocidad a la que se expande la onda de presión.|يضبط سرعة تمدد موجة الضغط.
Regula a quantidade de gotas que caem na cena.|Controls how many raindrops fall through the scene.|控制场景中落下的雨滴数量。|दृश्य में गिरने वाली बारिश की बूँदों की संख्या बदलता है।|Regula la cantidad de gotas que caen en la escena.|يتحكم في عدد قطرات المطر المتساقطة في المشهد.
Condensação|Condensation|凝结|संघनन|Condensación|التكاثف
Regula a intensidade da névoa de condensação.|Controls the density of the condensation mist.|控制凝结水雾的浓度。|संघनन से बनी धुंध का घनत्व बदलता है।|Regula la densidad de la bruma de condensación.|يتحكم في كثافة ضباب التكاثف.
Filtros|Filters|滤镜|फ़िल्टर|Filtros|الفلاتر
Configurações ocultas|Settings hidden|设置已隐藏|सेटिंग छिपी हैं|Ajustes ocultos|الإعدادات مخفية
Cores, variantes e filtros|Colors, variants and filters|颜色、变体和滤镜|रंग, रूप और फ़िल्टर|Colores, variantes y filtros|الألوان والأنماط والفلاتر
Painel e variantes|Panel and variants|面板和变体|पैनल और रूप|Panel y variantes|اللوحة والأنماط
Somente painel|Panel only|仅面板|केवल पैनल|Solo panel|اللوحة فقط
Alterne entre ajustes ocultos, controles rápidos, painel com variantes e somente painel.|Cycle through hidden settings, quick controls, panel with variants and panel only.|在隐藏设置、快捷控制、面板和变体与仅面板之间切换。|छिपी सेटिंग, त्वरित नियंत्रण, रूप सहित पैनल और केवल पैनल के बीच बदलें।|Alterna entre ajustes ocultos, controles rápidos, panel con variantes y solo panel.|بدّل بين إخفاء الإعدادات والتحكم السريع واللوحة مع الأنماط واللوحة فقط.
Escala|Scale|缩放|पैमाना|Escala|المقياس
Refração|Refraction|折射|अपवर्तन|Refracción|الانكسار
Pigmento|Pigment|颜料|रंगद्रव्य|Pigmento|الصبغة
Cáusticas|Caustics|焦散|प्रकाश पैटर्न|Cáusticas|تجمعات الضوء
Desfoque|Blur|模糊|धुंधलापन|Desenfoque|التمويه
Polimento|Polish|抛光|चमक|Pulido|الصقل
Cintilação|Shimmer|闪烁|झिलमिलाहट|Centelleo|التلألؤ
Profundidade das ondas|Wave depth|波深|तरंग की गहराई|Profundidad de las ondas|عمق الموجات
Espessura|Line weight|线条粗细|रेखा की मोटाई|Grosor|سماكة الخط
Variação de cor|Color drift|色彩变化|रंग परिवर्तन|Variación de color|تغير اللون
Grafite|Graphite|石墨|ग्रेफाइट|Grafito|الغرافيت
Intensidade do filtro|Filter strength|滤镜强度|फ़िल्टर की तीव्रता|Intensidad del filtro|شدة الفلتر
Peixes|Fish|鱼|मछलियाँ|Peces|الأسماك
Procedural MoGraph|Procedural MoGraph|Procedural MoGraph|Procedural MoGraph|Procedural MoGraph|Procedural MoGraph
Recursive Array|Recursive Array|Recursive Array|Recursive Array|Recursive Array|Recursive Array
Cubic Ocean|Cubic Ocean|Cubic Ocean|Cubic Ocean|Cubic Ocean|Cubic Ocean
Helical Machine|Helical Machine|Helical Machine|Helical Machine|Helical Machine|Helical Machine
Radial Bloom|Radial Bloom|Radial Bloom|Radial Bloom|Radial Bloom|Radial Bloom
Kinetic Lattice|Kinetic Lattice|Kinetic Lattice|Kinetic Lattice|Kinetic Lattice|Kinetic Lattice
Infinite Corridor|Infinite Corridor|Infinite Corridor|Infinite Corridor|Infinite Corridor|Infinite Corridor
Morphing Swarm|Morphing Swarm|Morphing Swarm|Morphing Swarm|Morphing Swarm|Morphing Swarm
Mechanical Mandala|Mechanical Mandala|Mechanical Mandala|Mechanical Mandala|Mechanical Mandala|Mechanical Mandala
Pendulum Choir|Pendulum Choir|摆锤合奏|लोलक समूह|Coro de péndulos|جوقة البندولات
Nove esculturas articuladas. Combine geometria, ramificações, materiais e cenários.|Nine articulated sculptures. Mix shapes, branches, materials and settings.|九种关节雕塑。组合几何形状、分支、材质和场景。|नौ जोड़दार मूर्तियाँ। आकृतियाँ, शाखाएँ, सामग्री और दृश्य मिलाएँ।|Nueve esculturas articuladas. Combina formas, ramas, materiales y escenarios.|تسع منحوتات مفصلية. اجمع بين الأشكال والفروع والمواد والمشاهد.
Camadas|Layers|层次|परतें|Capas|طبقات
Cenário|Scene|场景|दृश्य|Escenario|المشهد
Massa|Mass|质量|द्रव्यमान|Masa|الكتلة
Metamorfose|Metamorphosis|变形|रूपांतरण|Metamorfosis|التحول
Extensão dos ramos|Branch reach|分支长度|शाखा की लंबाई|Longitud de ramas|امتداد الفروع
Simetria relativa|Relative symmetry|相对对称性|सापेक्ष सममिति|Simetría relativa|التناظر النسبي
Dupla ramificação|Double branching|双分支|दोहरी शाखाएँ|Ramificación doble|تفرع مزدوج
Estrutura simples|Simple structure|简单结构|सरल संरचना|Estructura simple|هيكل بسيط
Galeria|Gallery|展厅|दीर्घा|Galería|معرض
Fundo liso|Plain background|纯色背景|सादी पृष्ठभूमि|Fondo liso|خلفية بسيطة
Torção orbital|Orbital twist|轨道扭转|कक्षीय मोड़|Torsión orbital|التواء مداري
Espelhamento axial|Axial mirror|轴向镜像|अक्षीय प्रतिबिंब|Reflejo axial|انعكاس محوري
Articulações|Joints|关节|जोड़|Articulaciones|مفاصل
Contrafase|Opposite phase|反相|विपरीत चरण|Contrafase|طور معاكس
Metal|Metal|金属|धातु|Metal|معدن
Fosco|Matte|哑光|मैट|Mate|مطفي
Vidro|Glass|玻璃|काँच|Vidrio|زجاج
Monocromático|Monochrome|单色|एकरंगी|Monocromático|أحادي اللون
Cerâmica|Ceramic|陶瓷|सिरेमिक|Cerámica|خزف
Complexidade|Complexity|复杂度|जटिलता|Complejidad|التعقيد
Densidade|Density|密度|घनत्व|Densidad|الكثافة
Simetria|Symmetry|对称性|सममिति|Simetría|التناظر
Propagação|Propagation|传播|प्रसार|Propagación|الانتشار
Zoom da câmera|Camera zoom|相机缩放|कैमरा ज़ूम|Zoom de cámara|تقريب الكاميرا
Movimento da câmera|Camera motion|相机运动|कैमरे की गति|Movimiento de cámara|حركة الكاميرا
Colossal|Colossal|巨型|विशाल|Colosal|هائل
Labirinto|Maze|迷宫|भूलभुलैया|Laberinto|متاهة
Em queda livre, a câmera se vira para olhar para cima e volta. Os graves engrossam as camadas e os médios deslocam a passagem pelo fractal.|In free fall the camera looks up and back again. Bass thickens the layers and mids shift the path through the fractal.|自由落体时相机向上看再转回。低音加厚层次，中音改变分形中的路径。|गिरते समय कैमरा ऊपर देखकर लौटता है। बास परतें मोटी करता है और मध्य स्वर फ्रैक्टल में रास्ता बदलते हैं।|En caída libre la cámara mira hacia arriba y vuelve. Los graves engrosan las capas y los medios desvían el recorrido por el fractal.|أثناء السقوط الحر تنظر الكاميرا لأعلى ثم تعود. يزيد الجهير سماكة الطبقات وتغيّر النغمات المتوسطة المسار عبر الشكل الكسيري.
Modo festa|Party mode|派对模式|पार्टी मोड|Modo fiesta|وضع الحفلة
Encerrar festa|End party|结束派对|पार्टी समाप्त करें|Terminar fiesta|إنهاء الحفلة
Tela cheia com troca automática de visuais.|Fullscreen with automatic visual changes.|全屏自动切换视觉效果。|फ़ुल स्क्रीन में दृश्य अपने आप बदलते हैं।|Pantalla completa con cambio automático de visuales.|ملء الشاشة مع تبديل تلقائي للمؤثرات.
Somente favoritos|Favorites only|仅收藏|केवल पसंदीदा|Solo favoritos|المفضلة فقط
Ative pelo menos dois visuais para esta seleção.|Enable at least two visuals for this selection.|请为此选择启用至少两个视觉效果。|कम से कम दो दृश्य चालू करें।|Activa al menos dos visuales para esta selección.|فعّل مؤثرين على الأقل لهذا الاختيار.
Spotify · YouTube|Spotify · YouTube|Spotify · YouTube|Spotify · YouTube|Spotify · YouTube|Spotify · YouTube
Areia de Chladni|Chladni sand|克拉德尼沙纹|क्लाडनी रेत|Arena de Chladni|رمال كلادني
A areia se concentra onde a placa quase não vibra. Misture harmônicos e explore os nós em ouro, porcelana ou obsidiana.|Sand collects where the plate barely vibrates. Mix harmonics and explore nodes in gold, porcelain or obsidian.|沙子聚集在板上几乎不振动的地方。混合谐波，探索金色、瓷器或黑曜石中的波节。|जहाँ प्लेट लगभग नहीं हिलती वहाँ रेत जमा होती है। हार्मोनिक मिलाएँ और सोने, चीनी मिट्टी या ऑब्सिडियन में नोड देखें।|La arena se acumula donde la placa apenas vibra. Mezcla armónicos y explora los nodos en oro, porcelana u obsidiana.|تتجمع الرمال حيث تكاد الصفيحة لا تهتز. امزج التوافقيات واستكشف العقد بالذهب أو الخزف أو السبج.
Dueto de ondas|Wave duet|波浪二重奏|तरंग युगल|Dúo de ondas|ثنائي الموجات
Onde crista e vale se anulam, aparece uma faixa escura. Em Fontes, escolha Ondas L/R para modular a interferência ou L/R puro para desenhar cada canal. Sem estéreo, ambos usam a onda mono.|A dark band appears where peaks and troughs cancel. In Sources, choose L/R waves to modulate interference or pure L/R to draw each channel. Without stereo both use the mono wave.|波峰和波谷抵消处会出现暗带。在来源中选择左右波调节干涉，或选择纯左右声道分别绘制。没有立体声时两者均使用单声道波形。|शिखर और गर्त के कटने पर काली पट्टी बनती है। स्रोत में व्यतिकरण के लिए L/R तरंगें या अलग चैनल दिखाने के लिए शुद्ध L/R चुनें। स्टीरियो के बिना दोनों मोनो तरंग लेते हैं।|Donde se anulan cresta y valle aparece una franja oscura. En Fuentes elige Ondas L/R para modular la interferencia o L/R puro para dibujar cada canal. Sin estéreo ambos usan la onda mono.|يظهر شريط داكن حيث تلغي القمة والقاع بعضهما. في المصادر اختر موجات L/R لضبط التداخل أو L/R الصافي لرسم كل قناة. بدون ستيريو تُستخدم موجة أحادية لكليهما.
Cóclea de luz|Cochlea of light|光之耳蜗|प्रकाश कर्णावर्त|Cóclea de luz|قوقعة الضوء
Dos graves no centro aos agudos na borda. Cada traço cresce com uma faixa da FFT. Memória acrescenta ecos ou distribui cinco segundos de som pela espiral.|Bass at the center, treble at the edge. Each stroke grows with one FFT band. Memory adds echoes or spreads five seconds of sound along the spiral.|低音在中心，高音在边缘。每条线随一个 FFT 频段增长。记忆模式添加回声或将五秒声音铺在螺旋上。|केंद्र में बास और किनारे पर ऊँचे स्वर। हर रेखा एक FFT बैंड के साथ बढ़ती है। मेमोरी गूँज जोड़ती है या पाँच सेकंड की ध्वनि सर्पिल पर फैलाती है।|Graves en el centro y agudos en el borde. Cada trazo crece con una banda FFT. Memoria añade ecos o reparte cinco segundos de sonido por la espiral.|الجهير في الوسط والحدّة عند الحافة. ينمو كل خط مع نطاق FFT. تضيف الذاكرة أصداء أو توزع خمس ثوان من الصوت على اللولب.
Cóclea 3D · Terreno espiral|3D cochlea · Spiral terrain|三维耳蜗 · 螺旋地形|3D कर्णावर्त · सर्पिल भूभाग|Cóclea 3D · Terreno espiral|قوقعة ثلاثية الأبعاد · تضاريس لولبية
O espectro sobe em caixas ao longo da espiral. A aresta acesa mostra o presente e as fileiras atrás dela guardam o relevo das últimas batidas.|The spectrum rises in blocks along the spiral. The lit edge shows the present while rows behind it preserve the shape of recent beats.|频谱沿螺旋以方块升起。发光边缘显示当下，后排保留最近节拍的起伏。|स्पेक्ट्रम सर्पिल पर खंडों में उठता है। चमकीला किनारा वर्तमान दिखाता है और पिछली पंक्तियाँ हाल की धड़कनों का आकार रखती हैं।|El espectro sube en bloques por la espiral. El borde iluminado muestra el presente y las filas de atrás guardan el relieve de los últimos pulsos.|يرتفع الطيف على شكل كتل على طول اللولب. تعرض الحافة المضيئة الحاضر وتحفظ الصفوف خلفها شكل النبضات الأخيرة.
Placa plana|Flat plate|平板|सपाट प्लेट|Placa plana|صفيحة مسطحة
Cúpula|Dome|穹顶|गुंबद|Cúpula|قبة
Linhas de nível|Contour lines|等高线|समोच्च रेखाएँ|Curvas de nivel|خطوط الكنتور
Poeira em órbita|Orbiting dust|环绕尘埃|परिक्रमा करती धूल|Polvo en órbita|غبار مداري
Iridescência|Iridescence|虹彩|इंद्रधनुषी चमक|Iridiscencia|تقزح
Dueto|Duet|二重奏|युगल|Dúo|ثنائي
Câmara de espelhos|Mirror chamber|镜室|दर्पण कक्ष|Cámara de espejos|غرفة المرايا
Vórtice|Vortex|漩涡|भंवर|Vórtice|دوامة
Frentes de pressão|Pressure fronts|压力波前|दाब तरंगाग्र|Frentes de presión|جبهات الضغط
Prisma|Prism|棱镜|प्रिज़्म|Prisma|منشور
Órbitas luminosas|Glowing orbits|发光轨道|चमकती कक्षाएँ|Órbitas luminosas|مدارات مضيئة
Náutilo|Nautilus|鹦鹉螺|नॉटिलस|Nautilo|نوتيلوس
Dália|Dahlia|大丽花|डहेलिया|Dalia|داليا
Fios de seda|Silk threads|丝线|रेशमी धागे|Hilos de seda|خيوط الحرير
Pérolas|Pearls|珍珠|मोती|Perlas|لآلئ
Eco invertido|Reverse echo|反向回声|उलटी गूँज|Eco invertido|صدى معكوس
Terreno espiral|Spiral terrain|螺旋地形|सर्पिल भूभाग|Terreno espiral|تضاريس لولبية
Anfiteatro|Amphitheater|圆形剧场|रंगभूमि|Anfiteatro|مدرج
Flor de cristal|Crystal flower|水晶花|क्रिस्टल फूल|Flor de cristal|زهرة بلورية
Escadaria helicoidal|Spiral staircase|螺旋楼梯|घुमावदार सीढ़ी|Escalera helicoidal|درج حلزوني
Arestas de néon|Neon edges|霓虹边缘|नियॉन किनारे|Bordes de neón|حواف نيون
Gelo e fogo|Ice and fire|冰与火|बर्फ़ और आग|Hielo y fuego|جليد ونار
Vista aérea|Aerial view|鸟瞰图|हवाई दृश्य|Vista aérea|منظر جوي
Aurora polar|Polar aurora|极光|ध्रुवीय ज्योति|Aurora polar|شفق قطبي
Troque a música aqui|Change the music here|在这里切换音乐|यहाँ संगीत बदलें|Cambia la música aquí|غيّر الموسيقى هنا
Experimente uma faixa pronta!|Try a sample track!|试试内置曲目！|कोई सैंपल ट्रैक सुनें!|¡Prueba una pista de ejemplo!|جرّب مقطعًا جاهزًا!
Sintonize uma rádio ao vivo!|Tune in to a live radio station!|收听电台直播！|लाइव रेडियो सुनें!|¡Escucha la radio en directo!|استمع إلى إذاعة مباشرة!
Ou use sua própria música!|Or play your own music!|或播放自己的音乐！|या अपना संगीत चलाएँ!|¡O reproduce tu propia música!|أو شغّل موسيقاك الخاصة!
Escolha uma faixa pronta|Pick a built-in track|选择内置曲目|तैयार ट्रैक चुनें|Elige una pista incluida|اختر مقطعًا جاهزًا
Spotify, YouTube, arquivos ou microfone|Spotify, YouTube, files or microphone|Spotify、YouTube、文件或麦克风|Spotify, YouTube, फ़ाइलें या माइक्रोफ़ोन|Spotify, YouTube, archivos o micrófono|Spotify أو YouTube أو ملفات أو ميكروفون
Explore por estilo ou país|Browse by genre or country|按类型或国家浏览|शैली या देश के अनुसार खोजें|Explora por género o país|تصفّح حسب النوع أو البلد
Combine sons da natureza|Mix nature sounds|混合自然声音|प्रकृति की ध्वनियाँ मिलाएँ|Combina sonidos de la naturaleza|امزج أصوات الطبيعة
Ouvindo prévia|Previewing|正在试听|पूर्वावलोकन चल रहा है|Escuchando una muestra|معاينة الصوت
Retomar último visual|Resume last visual|恢复上次的视觉效果|पिछला दृश्य फिर खोलें|Retomar último visual|استئناف آخر مؤثر
Continuar com a demo|Keep playing the demo|继续播放演示|डेमो जारी रखें|Seguir con la demo|متابعة العرض التجريبي
Que tal mais energia?|Ready for more energy?|想要更有活力的画面吗？|थोड़ी और ऊर्जा चाहिए?|¿Te apetece más energía?|هل تريد مزيدًا من الحيوية؟
O MilkDrop e outros visuais têm luzes piscantes, cores brilhantes e movimentos rápidos. Quer ativá-los?|MilkDrop and other visuals feature flashing lights, bright colors and fast motion. Turn them on?|MilkDrop 等视觉效果包含闪光、鲜艳的色彩和快速运动。要启用吗？|MilkDrop और दूसरे विज़ुअल में चमकती रोशनी, चटक रंग और तेज़ गति होती है। इन्हें चालू करें?|MilkDrop y otros visuales tienen luces intermitentes, colores brillantes y movimientos rápidos. ¿Quieres activarlos?|تتضمن مؤثرات MilkDrop وغيرها أضواء وامضة وألوانًا ساطعة وحركات سريعة. هل تريد تفعيلها؟
Sim, ver MilkDrop|Yes, show me MilkDrop|好，看看 MilkDrop|हाँ, MilkDrop दिखाएँ|Sí, quiero ver MilkDrop|نعم، أريد رؤية MilkDrop
Ficar no Zen|Stay in Zen|保持 Zen 模式|Zen में रहें|Seguir en Zen|البقاء في وضع Zen
Aqui você escolhe variantes e cores. Mais um toque abre todos os ajustes.|Choose variants and colors here. Tap again for all settings.|在这里选择变体和颜色。再点一次即可打开全部设置。|यहाँ रूप और रंग चुनें। सभी सेटिंग के लिए फिर से टैप करें।|Aquí eliges variantes y colores. Toca otra vez para ver todos los ajustes.|هنا تختار التنويعات والألوان. اضغط مرة أخرى لعرض جميع الإعدادات.
O que vem depois?|What happens next?|接下来会怎样？|आगे क्या होगा?|¿Qué viene después?|ماذا سيحدث بعد ذلك؟
Asas de luz|Wings of light|光之翼|रोशनी के पंख|Alas de luz|أجنحة من نور
Da frequência à matéria|From frequency to matter|从频率到物质|आवृत्ति से पदार्थ तक|De la frecuencia a la materia|من التردد إلى المادة
O espectro VFD se transforma em terreno 3D e se dispersa em uma nuvem violeta ao ritmo da música.|The VFD spectrum becomes 3D terrain and disperses into a violet cloud to the rhythm of the music.|VFD 频谱随音乐节奏变为三维地形，并散成紫色云团。|VFD स्पेक्ट्रम संगीत की लय पर 3D भूभाग बनता है और बैंगनी बादल में बिखर जाता है।|El espectro VFD se transforma en terreno 3D y se dispersa en una nube violeta al ritmo de la música.|يتحول طيف VFD إلى تضاريس ثلاثية الأبعاد ويتبدد في سحابة بنفسجية على إيقاع الموسيقى.
Cardume|Shoal|鱼群|मछलियों का झुंड|Banco de peces|سرب من الأسماك
As barras do espectro formam montanhas, abrem asas e se soltam em partículas de luz.|Spectrum bars form mountains, unfurl into wings and scatter into particles of light.|频谱柱堆叠成山，展开双翼，化作四散的光粒。|स्पेक्ट्रम की पट्टियाँ पहाड़ बनाती हैं, पंख फैलाती हैं और रोशनी के कणों में बिखर जाती हैं।|Las barras del espectro forman montañas, despliegan alas y se dispersan en partículas de luz.|تشكّل أعمدة الطيف جبالًا، ثم تفرد أجنحتها وتتناثر في هيئة جسيمات من الضوء.
Solte aqui sua música|Drop your music here|将音乐拖到这里|संगीत यहाँ छोड़ें|Suelta tu música aquí|أفلت موسيقاك هنا
Reduzir movimento do palco|Reduce stage motion|减少舞台动态|मंच की गति कम करें|Reducir movimiento del escenario|تقليل حركة العرض
Agrupar por estilo|Group by style|按风格分组|शैली के अनुसार समूह बनाएँ|Agrupar por estilo|تجميع حسب النمط
Todas as coleções|All collections|所有合集|सभी संग्रह|Todas las colecciones|كل المجموعات
Recentes|Recent|最近使用|हाल के|Recientes|الأخيرة
Calmos|Calm|舒缓|शांत|Tranquilos|هادئة
Intensos|Intense|强烈|तीव्र|Intensos|مكثفة
Ouvir exemplo|Play sample|播放示例|नमूना चलाएँ|Reproducir ejemplo|تشغيل عينة
Favoritar visual|Favorite visual|收藏视觉效果|दृश्य पसंदीदा में जोड़ें|Añadir visual a favoritos|إضافة العرض إلى المفضلة
Captura interrompida.|Capture interrupted.|捕获已中断。|कैप्चर बाधित हुआ।|Captura interrumpida.|توقف الالتقاط.
Reconectar|Reconnect|重新连接|फिर से कनेक्ट करें|Reconectar|إعادة الاتصال
Outros visuais|Other visuals|其他视觉效果|अन्य दृश्य|Otros efectos|مؤثرات أخرى
Esfera|Sphere|球体|गोला|Esfera|كرة
Octaedro|Octahedron|八面体|अष्टफलक|Octaedro|ثماني الأوجه
Cubo arredondado|Rounded cube|圆角立方体|गोल किनारों वाला घन|Cubo redondeado|مكعب مستدير الحواف
Terreno fixo|Fixed terrain|固定地形|स्थिर भूभाग|Terreno fijo|تضاريس ثابتة
Malha de arame|Wireframe|线框|वायरफ़्रेम|Malla|شبكة سلكية
Ocultar caixas|Hide speakers|隐藏音箱|स्पीकर छिपाएँ|Ocultar altavoces|إخفاء السماعات
Câmera|Camera|相机|कैमरा|Cámara|الكاميرا
Reativo|Reactive|响应式|प्रतिक्रियाशील|Reactivo|تفاعلي
Giro automático|Auto rotation|自动旋转|स्वचालित घुमाव|Giro automático|دوران تلقائي
Acabamento|Finish|外观|रूप|Acabado|المظهر
Balanço musical|Musical sway|随乐摇摆|संगीतमय झुकाव|Balanceo musical|تأرجح موسيقي
Baixa|Low|低|नीचा|Baja|منخفضة
Rente ao chão|Ground level|贴地|ज़मीन के पास|A ras del suelo|قرب الأرض
Altura|Height|高度|ऊँचाई|Altura|الارتفاع
Panorâmica|Panoramic|全景|विहंगम|Panorámica|بانورامية
Neve|Snow|雪|बर्फ़|Nieve|ثلج
Céu limpo|Clear sky|晴空|साफ़ आसमान|Cielo despejado|سماء صافية
Duração do plano (s)|Shot duration (s)|镜头时长（秒）|शॉट की अवधि (सेकंड)|Duración del plano (s)|مدة اللقطة (ث)
Ampliação da câmera|Camera magnification|镜头放大倍数|कैमरा आवर्धन|Ampliación de cámara|تكبير الكاميرا
Câmera fixa|Fixed camera|固定镜头|स्थिर कैमरा|Cámara fija|كاميرا ثابتة
Desativar brilho|Disable glow|关闭辉光|चमक बंद करें|Desactivar resplandor|إيقاف التوهج
Clima|Weather|天气|मौसम|Clima|الطقس
Terreno · Picos orbitais|Terrain · Orbital peaks|地形 · 环绕群峰|भूभाग · परिक्रमा करती चोटियाँ|Terreno · Picos orbitales|تضاريس · قمم مدارية
Montanhas sólidas crescem em camadas, com agudos perto da câmera e graves no horizonte.|Solid mountains rise in layers, with highs near the camera and bass on the horizon.|实体山峰分层升起，高频靠近镜头，低频位于地平线。|ठोस पहाड़ परतों में उठते हैं, ऊँची आवृत्तियाँ कैमरे के पास और बास क्षितिज पर होता है।|Montañas sólidas crecen en capas, con agudos cerca de la cámara y graves en el horizonte.|ترتفع الجبال الصلبة في طبقات، مع الترددات العالية قرب الكاميرا والمنخفضة عند الأفق.
Wireframe · Orbital|Wireframe · Orbital|线框 · 轨道|वायरफ़्रेम · कक्षीय|Malla · Orbital|شبكة سلكية · مدارية
Formas giratórias com resposta musical por face ou segmento.|Rotating shapes react to music by face or segment.|旋转形状的各个面或区段随音乐变化。|घूमती आकृतियों के फलक या खंड संगीत पर प्रतिक्रिया करते हैं।|Formas giratorias que reaccionan a la música por cara o segmento.|أشكال دوّارة تستجيب للموسيقى بحسب الوجه أو المقطع.
Toroide|Torus|环面|टोरस|Toroide|سطح حلقي
Cubo|Cube|立方体|घन|Cubo|مكعب
Tetraedro|Tetrahedron|四面体|चतुष्फलक|Tetraedro|رباعي الأوجه
Icosaedro|Icosahedron|二十面体|विंशतिफलक|Icosaedro|عشروني الأوجه
Dodecaedro|Dodecahedron|十二面体|द्वादशफलक|Dodecaedro|اثنا عشري الأوجه
Fita de Möbius|Möbius strip|莫比乌斯带|मोबियस पट्टी|Banda de Möbius|شريط موبيوس
Pulso conjunto|Pulse together|整体脉动|एक साथ स्पंदन|Pulso conjunto|نبض موحّد
Ocultar malha|Hide mesh|隐藏网格|जाली छिपाएँ|Ocultar malla|إخفاء الشبكة
Deformação|Deformation|变形|विरूपण|Deformación|تشوّه
Expandir e afundar|Expand and sink|向外扩张与向内凹陷|फैलाएँ और धँसाएँ|Expandir y hundir|تمدد وانكماش
Só expandir|Expand only|仅向外扩张|केवल फैलाएँ|Solo expandir|تمدد فقط
Só afundar|Sink only|仅向内凹陷|केवल धँसाएँ|Solo hundir|انكماش فقط
Núcleo|Core|核心|केंद्र|Núcleo|النواة
Sólido|Solid|实体|ठोस|Sólido|مصمت
Oculto|Hidden|隐藏|छिपा हुआ|Oculto|مخفي
Grade interna|Inner wireframe|内部线框|भीतरी वायरफ़्रेम|Malla interna|شبكة سلكية داخلية
Destaques|Highlights|高亮|हाइलाइट|Realce|إبراز
Destacar vértices|Highlight vertices|高亮顶点|शीर्ष उभारें|Resaltar vértices|إبراز الرؤوس
Destacar arestas|Highlight edges|高亮边缘|किनारे उभारें|Resaltar aristas|إبراز الحواف
Efeitos ópticos|Optical effects|光学效果|प्रकाशीय प्रभाव|Efectos ópticos|مؤثرات بصرية
Persistência visual|Visual persistence|视觉残留|दृश्य स्थायित्व|Persistencia visual|بقاء الأثر البصري
Astigmatismo|Astigmatism|像散|दृष्टिवैषम्य|Astigmatismo|اللابؤرية
Aberração cromática|Chromatic aberration|色差|वर्ण विपथन|Aberración cromática|الزيغ اللوني
Brilho difuso|Bloom|泛光|विसरित चमक|Resplandor difuso|توهج منتشر
Resposta musical|Music response|音乐响应|संगीत प्रतिक्रिया|Respuesta musical|الاستجابة للموسيقى
Malha|Mesh|网格|जाली|Malla|شبكة
Completa|Full|完整|पूरी|Completa|كاملة
Concêntrica|Concentric|同心|संकेंद्रित|Concéntrica|متحدة المركز
Vértices|Vertices|顶点|शीर्ष|Vértices|رؤوس
Radial|Radial|径向|त्रिज्यीय|Radial|شعاعية
Tecnologia|Technology|技术|तकनीक|Tecnología|التقنية
Como funciona|How it works|工作原理|यह कैसे काम करता है|Cómo funciona|كيف يعمل
Onda|Wave|波形|तरंग|Onda|الموجة
Espectro|Spectrum|频谱|स्पेक्ट्रम|Espectro|الطيف
Visual|Visual|画面|दृश्य|Imagen|الصورة
A onda mostra como o som varia no tempo. A transformada rápida de Fourier (FFT) mede a força de cada frequência em um trecho curto. O resultado é o espectro.|The wave shows how sound changes over time. A fast Fourier transform (FFT) measures the strength of each frequency in a short segment. The result is the spectrum.|波形显示声音随时间的变化。快速傅里叶变换（FFT）测量短片段中各频率的强度，得到频谱。|तरंग दिखाती है कि समय के साथ ध्वनि कैसे बदलती है। फास्ट फूरियर ट्रांसफॉर्म (FFT) एक छोटे अंश में हर आवृत्ति की तीव्रता मापता है। इससे स्पेक्ट्रम मिलता है।|La onda muestra cómo cambia el sonido con el tiempo. La transformada rápida de Fourier (FFT) mide la intensidad de cada frecuencia en un fragmento breve. El resultado es el espectro.|تُظهر الموجة تغير الصوت مع الزمن. يقيس تحويل فورييه السريع (FFT) شدة كل تردد في مقطع قصير فنحصل على الطيف.
Nesta simulação, os graves expandem o círculo, os médios formam pétalas e os agudos acendem pontos de luz.|In this simulation, bass expands the circle, mids shape the petals and treble lights up the dots.|在此模拟中，低音使圆圈扩大，中音形成花瓣，高音点亮光点。|इस उदाहरण में बास से घेरा फैलता है, मध्य सुरों से पंखुड़ियाँ बनती हैं और ऊँचे सुरों से बिंदु चमकते हैं।|En esta simulación, los graves expanden el círculo, los medios forman pétalos y los agudos iluminan los puntos.|في هذه المحاكاة توسّع الترددات المنخفضة الدائرة، وتشكّل المتوسطة البتلات، وتضيء العالية النقاط.
Estilo|Style|风格|शैली|Estilo|النمط
Espelhado|Mirrored|镜像|प्रतिबिंब|Espejo|انعكاس
Barras|Bars|条形|पट्टियाँ|Barras|أعمدة
Linha|Line|线条|रेखा|Línea|خط
Aurora|Aurora|极光|ध्रुवीय ज्योति|Aurora|شفق
Tempestade|Storm|风暴|तूफ़ान|Tormenta|عاصفة
Espiral|Spiral|螺旋|सर्पिल|Espiral|لولب
Flor|Flower|花|फूल|Flor|زهرة
Manter o som ligado|Keep sound on|保持声音开启|आवाज़ चालू रखें|Mantener el sonido|إبقاء الصوت مفعّلًا
Aproxime o cursor para aumentar o volume|Move closer to turn it up|移近鼠标可提高音量|आवाज़ बढ़ाने के लिए कर्सर पास लाएँ|Acerca el cursor para subir el volumen|قرّب المؤشر لرفع الصوت
Idioma|Language|语言|भाषा|Idioma|اللغة
Zoom aleatório|Random zoom|随机缩放|यादृच्छिक ज़ूम|Zoom aleatorio|تكبير عشوائي
Aleatório|Random|随机|यादृच्छिक|Aleatorio|عشوائي
Controles do aparelho|Device controls|设备控件|उपकरण नियंत्रण|Controles del equipo|عناصر التحكم
Ocultos|Hidden|隐藏|छिपे|Ocultos|مخفية
Visíveis|Visible|显示|दिखते हैं|Visibles|ظاهرة
Face da tecla|Key surface|按键表面|बटन की सतह|Superficie de la tecla|سطح الزر
Detalhe fixo|Fixed close-up|固定特写|स्थिर क्लोज़-अप|Detalle fijo|لقطة مقرّبة ثابتة
Com a câmera fixa, escolha um dos cinco detalhes para examinar o foco sem interromper os medidores.|With the camera fixed, choose one of five close-ups to inspect focus while the meters keep running.|固定相机时，可选择五个特写之一查看焦点，仪表会继续运行。|स्थिर कैमरे में फ़ोकस देखने के लिए पाँच में से एक क्लोज़-अप चुनें। मीटर चलते रहेंगे।|Con la cámara fija, elige uno de los cinco detalles para examinar el enfoque sin detener los medidores.|مع تثبيت الكاميرا، اختر واحدة من خمس لقطات مقرّبة لفحص التركيز مع استمرار عمل العدادات.
Supermacro|Extreme close-up|超微距|सुपर मैक्रो|Supermacro|تقريب شديد
Fixa a câmera no detalhe do instrumento selecionado. Os medidores continuam ativos.|Locks the camera on a detail of the selected instrument while its meters keep running.|将相机固定在所选仪表的细节上，仪表仍继续工作。|चुने हुए उपकरण के एक हिस्से पर कैमरा स्थिर करता है। मीटर चलते रहते हैं।|Fija la cámara en un detalle del instrumento seleccionado. Los medidores siguen activos.|يثبّت الكاميرا على جزء من الجهاز المحدد مع استمرار عمل العدادات.
Plano geral|Wide shot|全景|वाइड शॉट|Plano general|لقطة واسعة
Plano focal|Focal plane|焦平面|फ़ोकस तल|Plano focal|المستوى البؤري
Fósforo|Phosphor|荧光粉|फॉस्फर|Fósforo|الفوسفور
Grade elétrica|Control grid|栅极|नियंत्रण ग्रिड|Rejilla eléctrica|شبكة التحكم
Malha da grade|Grid pattern|栅格图案|ग्रिड पैटर्न|Patrón de rejilla|نمط الشبكة
Losangos|Diamonds|菱形|हीरक|Rombos|معينات
Retangular|Rectangular|矩形|आयताकार|Rectangular|مستطيل
Hexagonal|Hexagonal|六边形|षट्कोणीय|Hexagonal|سداسي
Abertura|Aperture|光圈|अपर्चर|Apertura|فتحة العدسة
Distância de foco|Focus distance|对焦距离|फ़ोकस दूरी|Distancia de enfoque|مسافة التركيز
Expansão do depósito|Deposit spread|沉积扩散|जमाव का फैलाव|Expansión del depósito|انتشار الترسيب
Plano de fundo|Rear layer|后层|पिछली परत|Capa posterior|الطبقة الخلفية
Plano frontal|Front layer|前层|सामने की परत|Capa frontal|الطبقة الأمامية
Escala do medidor|Meter scale|仪表刻度|मीटर का पैमाना|Escala del medidor|تدريج المقياس
Agulha|Needle|指针|सुई|Aguja|الإبرة
Máscara do VU|VU mask|VU 表遮罩|VU मास्क|Máscara del VU|قناع مقياس VU
Máscara original|Original mask|原始遮罩|मूल मास्क|Máscara original|القناع الأصلي
Meia-lua|Crescent|新月|अर्धचंद्र|Media luna|هلال
Degraus|Steps|阶梯|सीढ़ियाँ|Escalones|درجات
Arco duplo|Double arch|双拱|दोहरा मेहराब|Arco doble|قوس مزدوج
Muda o recorte da placa que cobre a base das duas agulhas.|Changes the shape of the cover over the base of both needles.|改变两根指针底部盖板的开口形状。|दोनों सुइयों के आधार को ढकने वाली प्लेट का आकार बदलता है।|Cambia el contorno de la placa que cubre la base de las dos agujas.|يغيّر شكل اللوحة التي تغطي قاعدة الإبرتين.
Máscara LCD|LCD mask|液晶遮罩|एलसीडी मास्क|Máscara LCD|قناع شاشة LCD
Traço luminoso|Glowing trace|发光轨迹|चमकती रेखा|Trazo luminoso|الأثر المضيء
Escala da tela|Screen graticule|屏幕刻度|स्क्रीन की ग्रिड|Retícula de la pantalla|شبكة تدريج الشاشة
Inscrições|Markings|铭文|अंकन|Inscripciones|النقوش
Carretéis|Reels|卷盘|रील|Carretes|البكرات
Aro metálico|Metal rim|金属环|धातु का घेरा|Aro metálico|الإطار المعدني
Escolhe a camada que fica nítida. Vidro foca a face externa do aparelho. O modo manual fixa a distância.|Selects the layer in focus. Glass focuses on the outer face of the device. Manual mode locks the distance.|选择清晰的层。玻璃模式对焦设备外表面。手动模式锁定距离。|वह परत चुनता है जो साफ़ दिखती है। काँच चुनने पर उपकरण की बाहरी सतह पर फ़ोकस होता है। मैनुअल मोड दूरी स्थिर रखता है।|Selecciona la capa nítida. Vidrio enfoca la cara exterior del aparato. El modo manual fija la distancia.|يحدد الطبقة التي تظهر بوضوح. يركز خيار الزجاج على الوجه الخارجي للجهاز. يثبّت الوضع اليدوي المسافة.
No modo manual, 0 foca a camada do fundo, 1 a camada intermediária e 2 o vidro.|In manual mode, 0 focuses on the rear layer, 1 on the middle layer and 2 on the glass.|在手动模式下，0 对焦后层，1 对焦中间层，2 对焦玻璃。|मैनुअल मोड में 0 पिछली परत, 1 बीच की परत और 2 काँच पर फ़ोकस करता है।|En el modo manual, 0 enfoca la capa posterior, 1 la intermedia y 2 el vidrio.|في الوضع اليدوي، يركز 0 على الطبقة الخلفية و1 على الطبقة الوسطى و2 على الزجاج.
Valores menores mantêm mais camadas nítidas. Valores maiores desfocam mais as camadas fora do plano focal.|Lower values keep more layers sharp. Higher values blur layers farther from the focal plane.|较低的值让更多层清晰。较高的值让焦平面外的层更加模糊。|कम मान अधिक परतों को साफ़ रखते हैं। ज़्यादा मान फ़ोकस तल से दूर की परतों को अधिक धुँधला करते हैं।|Los valores bajos mantienen más capas nítidas. Los valores altos desenfocan más las capas fuera del plano focal.|تبقي القيم الأقل مزيدًا من الطبقات حادة. وتزيد القيم الأعلى ضبابية الطبقات البعيدة عن المستوى البؤري.
Escolhe o desenho da malha metálica nos módulos VFD. No modo automático, cada aparelho usa sua própria malha.|Selects the metal mesh pattern on VFD modules. In automatic mode, each device uses its own mesh.|选择 VFD 模块的金属网图案。自动模式下，每台设备使用自己的网格。|VFD मॉड्यूल की धातु जाली का पैटर्न चुनता है। स्वचालित मोड में हर उपकरण अपनी जाली इस्तेमाल करता है।|Selecciona el patrón de la malla metálica de los módulos VFD. En modo automático, cada aparato usa su propia malla.|يحدد نمط الشبكة المعدنية في وحدات VFD. في الوضع التلقائي، يستخدم كل جهاز شبكته الخاصة.
Aumenta a irregularidade e a expansão das bordas do depósito de fósforo e das inscrições impressas.|Makes the edges of the phosphor deposit and printed markings spread and become more irregular.|让荧光粉沉积与印刷标记的边缘扩散并变得更不规则。|फ़ॉस्फ़र के जमाव और मुद्रित चिह्नों के किनारों को फैलाता है और अधिक अनियमित बनाता है।|Extiende e irregulariza los bordes del depósito de fósforo y de las inscripciones impresas.|يوسّع حواف طبقة الفوسفور والعلامات المطبوعة ويزيد عدم انتظامها.
Escolhe a camada nítida de cada módulo. Na rota automática, o alvo acompanha a peça e o modo manual mantém a distância fixa.|Selects the layer in focus on each module. On the automatic route, the target follows the device. Manual mode locks the distance.|选择每个模块的清晰层。自动路线中焦点随设备变化，手动模式会锁定距离。|हर मॉड्यूल की साफ़ दिखने वाली परत चुनता है। स्वचालित मार्ग में लक्ष्य उपकरण के साथ बदलता है। मैनुअल मोड दूरी स्थिर रखता है।|Selecciona la capa nítida de cada módulo. En la ruta automática, el objetivo sigue al aparato. El modo manual fija la distancia.|يحدد الطبقة التي تظهر بوضوح في كل وحدة. يتغير الهدف حسب الجهاز في المسار التلقائي، ويثبّت الوضع اليدوي المسافة.
Aumenta a irregularidade e a expansão das bordas da tinta impressa e do depósito de fósforo.|Makes the edges of the printed ink and phosphor deposit spread and become more irregular.|让印刷墨迹和荧光粉沉积的边缘扩散并变得更不规则。|मुद्रित स्याही और फ़ॉस्फ़र के जमाव के किनारों को फैलाता है और अधिक अनियमित बनाता है।|Extiende e irregulariza los bordes de la tinta impresa y del depósito de fósforo.|يوسّع حواف الحبر المطبوع وطبقة الفوسفور ويزيد عدم انتظامها.
Efeitos reduzidos|Effects reduced|特效已降低|प्रभाव कम किए गए|Efectos reducidos|تأثيرات مخفّضة
Qualidade reduzida para manter a fluidez|Quality reduced to keep motion smooth|已降低画质以保持流畅|गति सुचारु रखने के लिए गुणवत्ता घटाई गई|Calidad reducida para mantener la fluidez|خُفّضت الجودة للحفاظ على سلاسة الحركة
Mostrar aviso de qualidade reduzida|Show reduced quality indicator|显示画质降低提示|गुणवत्ता घटने का संकेत दिखाएँ|Mostrar aviso de calidad reducida|إظهار مؤشر انخفاض الجودة
Ocultar o aviso mantém a adaptação de qualidade ativa.|Quality still adapts when the indicator is hidden.|隐藏提示后仍会自动调整画质。|संकेत छिपाने पर भी गुणवत्ता अपने आप बदलती रहेगी।|La calidad se sigue adaptando al ocultar el aviso.|يستمر ضبط الجودة تلقائيًا عند إخفاء المؤشر.
Resolução|Resolution|分辨率|रिज़ॉल्यूशन|Resolución|الدقة
Brilho suavizado|Reduced glow|辉光已减弱|चमक घटाई गई|Resplandor reducido|توهج مخفّض
Limite de quadros|Frame rate limit|帧率限制|फ़्रेम दर सीमा|Límite de fotogramas|حدّ معدل الإطارات
Análise → imagem|Analysis → image|分析 → 图像|विश्लेषण → छवि|Análisis → imagen|التحليل ← الصورة
Sem redução automática|No automatic reduction|无自动降低|कोई स्वचालित कमी नहीं|Sin reducción automática|بلا تخفيض تلقائي
Automático|Automatic|自动|स्वचालित|Automático|تلقائي
putsputs · Visualizador de música online|putsputs · Online music visualizer|putsputs · 在线音乐可视化工具|putsputs · ऑनलाइन म्यूज़िक विज़ुअलाइज़र|putsputs · Visualizador de música en línea|putsputs · عرض الموسيقى بصريًا عبر الإنترنت
Veja sua música ganhar forma em tempo real. Escolha um visual e use o som do computador, o microfone ou um arquivo de áudio direto no navegador.|Watch your music take shape in real time. Choose a visual and use computer audio, your microphone or an audio file in your browser.|在浏览器中选择视觉效果，使用电脑声音、麦克风或音频文件，实时观看音乐化为画面。|अपने ब्राउज़र में विज़ुअल चुनें और कंप्यूटर की आवाज़, माइक्रोफ़ोन या ऑडियो फ़ाइल से संगीत को रीयल टाइम में आकार लेते देखें।|Mira cómo tu música cobra forma en tiempo real. Elige un efecto y usa el sonido del ordenador, el micrófono o un archivo de audio en tu navegador.|شاهد موسيقاك تتشكل لحظيًا. اختر تأثيرًا بصريًا واستخدم صوت الكمبيوتر أو الميكروفون أو ملفًا صوتيًا في متصفحك.
Pular para o visual|Skip to the visual|跳到视觉效果|दृश्य पर जाएँ|Ir a la visualización|انتقل إلى العرض البصري
putsputs · início|putsputs · home|putsputs · 主页|putsputs · मुखपृष्ठ|putsputs · inicio|putsputs · الرئيسية
Como você quer explorar?|How would you like to explore?|你想如何探索？|आप कैसे एक्सप्लोर करना चाहते हैं?|¿Cómo quieres explorar?|كيف تريد الاستكشاف؟
Ajustar|Adjust|调整|समायोजित करें|Ajustar|ضبط
Mais opções|More options|更多选项|और विकल्प|Más opciones|المزيد من الخيارات
Escolher segmento|Choose section|选择分组|खंड चुनें|Elegir sección|اختر القسم
Configurações|Settings|设置|सेटिंग्स|Configuración|الإعدادات
Curtir|Enjoy|欣赏|आनंद लें|Disfrutar|استمتع
Brincar|Play|玩转|प्रयोग करें|Jugar|جرّب
Criar|Create|创作|बनाएँ|Crear|ابتكر
Sobre · créditos · atalhos|About · credits · shortcuts|关于 · 制作人员 · 快捷键|परिचय · श्रेय · शॉर्टकट|Acerca de · créditos · atajos|حول الموقع · الاعتمادات · الاختصارات
Músicas livres · créditos|Free music · credits|免费音乐 · 署名|मुक्त संगीत · श्रेय|Música libre · créditos|موسيقى حرة · الاعتمادات
). Licença|). License|）。授权许可：|)। लाइसेंस|). Licencia|). الترخيص
Creative Commons Atribuição 4.0|Creative Commons Attribution 4.0|知识共享署名 4.0|क्रिएटिव कॉमन्स एट्रिब्यूशन 4.0|Creative Commons Atribución 4.0|المشاع الإبداعي — نَسب المُصنَّف 4.0
. MP3 originais, sem alterações.|. Original MP3s, unmodified.|。原始 MP3 未经修改。|। मूल MP3 में बदलाव नहीं किए गए हैं।|. MP3 originales, sin modificaciones.|. ملفات MP3 الأصلية دون تعديل.
Fontes:|Sources:|来源：|स्रोत:|Fuentes:|المصادر:
◌ Seu áudio fica aqui.|◌ Your audio stays here.|◌ 你的音频留在此处。|◌ आपका ऑडियो यहीं रहता है।|◌ Tu audio se queda aquí.|◌ يبقى صوتك هنا.
Privacidade e funcionamento|Privacy and how it works|隐私与工作原理|गोपनीयता और कार्यप्रणाली|Privacidad y funcionamiento|الخصوصية وطريقة العمل
Os presets integrados não gravam nem enviam o áudio para servidores. A análise acontece no navegador. O código do editor, presets criados e preferências são salvos apenas neste navegador. As fontes são servidas por este site; p5.js e Ace são carregados por CDN.|Built-in presets neither record audio nor send it to servers. Your browser analyzes it locally. Editor code, custom presets, and preferences are saved only in this browser. This site hosts the fonts, and p5.js and Ace load from a CDN.|内置预设不会录音，也不会将音频发送到服务器。分析在浏览器中进行。编辑器代码、自定义预设和偏好设置仅保存在此浏览器中。字体由本站提供，p5.js 和 Ace 通过 CDN 加载。|बिल्ट-इन प्रीसेट ऑडियो रिकॉर्ड नहीं करते और उसे सर्वर पर नहीं भेजते। विश्लेषण ब्राउज़र में होता है। संपादक का कोड, आपके प्रीसेट और प्राथमिकताएँ इसी ब्राउज़र में सहेजे जाते हैं। फ़ॉन्ट इस साइट से और p5.js व Ace CDN से लोड होते हैं।|Los presets integrados no graban ni envían audio a servidores. El navegador realiza el análisis. El código del editor, los presets propios y las preferencias solo se guardan en este navegador. Las fuentes se sirven desde este sitio, y p5.js y Ace se cargan mediante una CDN.|لا تسجل الإعدادات المدمجة الصوت ولا ترسله إلى خوادم. يجري التحليل في المتصفح. تُحفظ شيفرة المحرر والإعدادات المخصصة والتفضيلات في هذا المتصفح فقط. يوفر الموقع الخطوط، ويُحمّل p5.js وAce عبر شبكة توصيل المحتوى.
Compartilhar o áudio de uma aba ou tela exige sua permissão. A captura acontece nesta página e precisa ser reconectada depois de recarregar. Presets personalizados executam o código que você carregar.|Sharing audio from a tab or screen requires your permission. Capture runs on this page and must be reconnected after a reload. Custom presets run the code you load.|共享标签页或屏幕音频需要你的许可。音频在此页面捕获，刷新后需重新连接。自定义预设会运行你加载的代码。|टैब या स्क्रीन का ऑडियो साझा करने के लिए आपकी अनुमति चाहिए। कैप्चर इसी पेज पर होता है और पेज फिर लोड करने पर उसे दोबारा कनेक्ट करना होगा। कस्टम प्रीसेट आपका लोड किया हुआ कोड चलाते हैं।|Compartir el audio de una pestaña o pantalla requiere tu permiso. La captura ocurre en esta página y hay que volver a conectarla al recargar. Los presets personalizados ejecutan el código que cargues.|تتطلب مشاركة صوت علامة تبويب أو شاشة إذنك. يجري التقاط الصوت في هذه الصفحة، وتلزم إعادة الاتصال بعد تحديثها. تشغّل الإعدادات المخصصة الشيفرة التي تحمّلها.
Feito com p5.js. Inspirado no AVS do Winamp.|Built with p5.js. Inspired by Winamp AVS.|使用 p5.js 制作，灵感来自 Winamp AVS。|p5.js से बनाया गया। Winamp AVS से प्रेरित।|Hecho con p5.js. Inspirado en AVS de Winamp.|صُنع باستخدام p5.js، واستُوحي من AVS في Winamp.
Iluminação do palco|Stage lighting|舞台照明|मंच की रोशनी|Iluminación del escenario|إضاءة المسرح
Normal|Normal|正常|सामान्य|Normal|عادي
Noturno|Night|夜间|रात्रि|Nocturno|ليلي
Dia / noite|Day / night|日间 / 夜间|दिन / रात|Día / noche|نهار / ليل
Ativar modo dia|Switch to day mode|切换到日间模式|दिन का मोड चालू करें|Activar modo de día|تفعيل الوضع النهاري
Ativar modo noite|Switch to night mode|切换到夜间模式|रात का मोड चालू करें|Activar modo de noche|تفعيل الوضع الليلي
Reprodução|Playback|播放|प्लेबैक|Reproducción|التشغيل
♫ Música de exemplo|♫ Sample music|♫ 示例音乐|♫ उदाहरण संगीत|♫ Música de ejemplo|♫ موسيقى تجريبية
Música de exemplo|Sample music|示例音乐|उदाहरण संगीत|Música de ejemplo|موسيقى تجريبية
Rádios do mundo|World radio|世界电台|दुनिया के रेडियो|Radios del mundo|إذاعات من العالم
Estilo musical|Music genre|音乐风格|संगीत शैली|Género musical|النوع الموسيقي
País|Country|国家或地区|देश|País|البلد
Todos os estilos|All genres|所有风格|सभी शैलियाँ|Todos los géneros|كل الأنواع
Todos os países|All countries|所有国家和地区|सभी देश|Todos los países|كل البلدان
Nenhuma rádio com esses filtros.|No stations match these filters.|没有符合这些条件的电台。|इन फ़िल्टर से कोई स्टेशन नहीं मिला।|Ninguna radio coincide con estos filtros.|لا توجد محطات تطابق عوامل التصفية هذه.
Mostrar mais músicas|Show more songs|显示更多歌曲|और गाने दिखाएँ|Mostrar más canciones|عرض المزيد من الأغاني
Mostrar mais rádios|Show more stations|显示更多电台|और स्टेशन दिखाएँ|Mostrar más radios|عرض محطات أخرى
Rock e indie|Rock and indie|摇滚与独立音乐|रॉक और इंडी|Rock e indie|روك وإندي
Pop e hits|Pop and hits|流行与热门歌曲|पॉप और हिट गाने|Pop y éxitos|بوب وأغانٍ رائجة
Eletrônica|Electronic|电子音乐|इलेक्ट्रॉनिक|Electrónica|موسيقى إلكترونية
Jazz e blues|Jazz and blues|爵士与布鲁斯|जैज़ और ब्लूज़|Jazz y blues|جاز وبلوز
Soul e funk|Soul and funk|灵魂乐与放克|सोल और फ़ंक|Soul y funk|سول وفانك
Hip-hop e rap|Hip-hop and rap|嘻哈与说唱|हिप-हॉप और रैप|Hip-hop y rap|هيب هوب وراب
Música clássica|Classical music|古典音乐|शास्त्रीय संगीत|Música clásica|موسيقى كلاسيكية
Música regional e do mundo|Regional and world music|地区音乐与世界音乐|क्षेत्रीय और विश्व संगीत|Música regional y del mundo|موسيقى إقليمية وعالمية
Eclética|Eclectic|多元音乐|मिश्रित संगीत|Ecléctica|موسيقى متنوعة
Seu áudio|Your audio|你的音频|आपका ऑडियो|Tu audio|صوتك
Compartilhamento sem áudio|Sharing without audio|未共享音频|बिना ऑडियो के साझाकरण|Compartiendo sin audio|مشاركة بدون صوت
Compartilhar novamente|Share again|重新共享|फिर से साझा करें|Volver a compartir|مشاركة مجددًا
Meu som|My audio|我的音频|मेरा ऑडियो|Mi audio|صوتي
Rádios|Online radio|电台|रेडियो|Radios|إذاعات
Músicas de amostra|Sample tracks|示例音乐|उदाहरण संगीत|Música de ejemplo|موسيقى تجريبية
Mostrar todas as músicas de amostra|Show all sample tracks|显示所有示例曲目|सभी उदाहरण गीत दिखाएँ|Mostrar todas las canciones de ejemplo|عرض كل المقاطع التجريبية
Músicas de exemplo|Sample music|示例音乐|उदाहरण संगीत|Música de ejemplo|موسيقى تجريبية
Rádio ao vivo|Live radio|电台直播|लाइव रेडियो|Radio en directo|إذاعة مباشرة
Descobertas via|Discoveries via|电台发现来自|स्टेशन खोज का स्रोत|Descubrimientos vía|اكتشاف المحطات عبر

Nenhuma rádio do sorteio respondeu. Tente de novo.|No random station responded. Try again.|未能连接到随机电台。请重试。|कोई भी चुना गया स्टेशन नहीं खुला। फिर कोशिश करें।|Ninguna emisora del sorteo respondió. Inténtalo de nuevo.|لم تستجب أي محطة عشوائية. حاول مجددًا.
Tocando agora|Now playing|正在播放|अभी चल रहा है|Sonando ahora|قيد التشغيل الآن
Favoritar rádio|Favorite station|收藏电台|रेडियो पसंदीदा में जोड़ें|Marcar radio como favorita|إضافة المحطة للمفضلة
Remover dos favoritos|Remove from favorites|取消收藏|पसंदीदा से हटाएं|Eliminar de favoritos|إزالة من المفضلة
Não foi possível salvar os favoritos.|Could not save favorites.|无法保存收藏。|पसंदीदा सेव नहीं हुए।|No se pudieron guardar los favoritos.|تعذر حفظ المفضلة.
Me leva pra algum lugar|Take me somewhere|带我去个地方|मुझे कहीं ले चलो|Llévame a algún lugar|خذني إلى مكان ما
Sintonizando…|Tuning in…|正在调频…|ट्यून हो रहा है…|Sintonizando…|جارٍ ضبط المحطة…
Rádio indisponível|Station unavailable|电台暂不可用|स्टेशन उपलब्ध नहीं है|Emisora no disponible|المحطة غير متاحة
Esta rádio está indisponível. Tente outra estação.|This station is unavailable. Try another one.|此电台暂不可用。请试试其他电台。|यह स्टेशन उपलब्ध नहीं है। कोई दूसरा स्टेशन आज़माएँ।|Esta emisora no está disponible. Prueba otra.|هذه المحطة غير متاحة. جرّب محطة أخرى.
Estados Unidos|United States|美国|संयुक्त राज्य अमेरिका|Estados Unidos|الولايات المتحدة
França|France|法国|फ़्रांस|Francia|فرنسا
Reino Unido|United Kingdom|英国|यूनाइटेड किंगडम|Reino Unido|المملكة المتحدة
Londres|London|伦敦|लंदन|Londres|لندن
Alemanha|Germany|德国|जर्मनी|Alemania|ألمانيا
Portugal|Portugal|葡萄牙|पुर्तगाल|Portugal|البرتغال
♫ Seu arquivo|♫ Your file|♫ 你的文件|♫ आपकी फ़ाइल|♫ Tu archivo|♫ ملفك
♫ Áudio de aba ou do computador|♫ Tab or computer audio|♫ 标签页或电脑音频|♫ टैब या कंप्यूटर का ऑडियो|♫ Audio de pestaña o del ordenador|♫ صوت علامة تبويب أو الكمبيوتر
♫ Escolher áudio|♫ Choose audio|♫ 选择音频|♫ ऑडियो चुनें|♫ Elegir audio|♫ اختر الصوت
Pausar / retomar música|Pause / resume music|暂停 / 继续播放音乐|संगीत रोकें / जारी रखें|Pausar / reanudar música|إيقاف الموسيقى مؤقتًا / استئنافها
Pausar|Pause|暂停|रोकें|Pausar|إيقاف مؤقت
Pausar música|Pause music|暂停音乐|संगीत रोकें|Pausar música|إيقاف الموسيقى مؤقتًا
Retomar música|Resume music|继续播放音乐|संगीत जारी रखें|Reanudar música|استئناف الموسيقى
Pausar animação|Pause animation|暂停动画|ऐनिमेशन रोकें|Pausar animación|إيقاف الحركة مؤقتًا
Retomar animação|Resume animation|继续播放动画|ऐनिमेशन जारी रखें|Reanudar animación|استئناف الحركة
Posição na música|Playback position|播放位置|संगीत में स्थिति|Posición de reproducción|موضع التشغيل
Ligar som|Unmute|取消静音|आवाज़ चालू करें|Activar sonido|تشغيل الصوت
Silenciar|Mute|静音|आवाज़ बंद करें|Silenciar|كتم الصوت
Ligar / desligar som|Toggle sound|切换静音|आवाज़ चालू / बंद करें|Activar / desactivar sonido|تشغيل الصوت / كتمه
Volume|Volume|音量|वॉल्यूम|Volumen|مستوى الصوت
Carregando exemplo…|Loading sample…|正在加载示例…|उदाहरण लोड हो रहा है…|Cargando ejemplo…|جارٍ تحميل الموسيقى التجريبية…
Carregando…|Loading…|正在加载…|लोड हो रहा है…|Cargando…|جارٍ التحميل…
Compilando shader…|Compiling shader…|正在编译着色器…|शेडर कंपाइल हो रहा है…|Compilando shader…|جارٍ تجميع المظلّل…
Pausado|Paused|已暂停|रुका हुआ|En pausa|متوقف مؤقتًا
Nenhum áudio conectado|No audio connected|未连接音频|कोई ऑडियो कनेक्ट नहीं है|Sin audio conectado|لا يوجد صوت متصل
Fonte de áudio|Audio source|音频来源|ऑडियो स्रोत|Fuente de audio|مصدر الصوت
Arquivo de áudio|Audio file|音频文件|ऑडियो फ़ाइल|Archivo de audio|ملف صوتي
Do computador|From your computer|从设备选择|कंप्यूटर से|Del ordenador|من جهازك
Um ou vários arquivos|One or more files|一个或多个文件|एक या कई फ़ाइलें|Uno o varios archivos|ملف واحد أو أكثر
Pasta inteira|Entire folder|整个文件夹|पूरा फ़ोल्डर|Carpeta completa|مجلد كامل
Guardar neste navegador|Keep in this browser|保存在此浏览器中|इस ब्राउज़र में रखें|Guardar en este navegador|احفظ في هذا المتصفح
Até 10 músicas e 100 MB no total.|Up to 10 tracks and 100 MB total.|最多 10 首曲目，总计 100 MB。|अधिकतम 10 गाने और कुल 100 MB।|Hasta 10 canciones y 100 MB en total.|حتى 10 مقاطع و100 ميغابايت إجمالًا.
Músicas salvas|Saved music|已保存的音乐|सहेजे गए गाने|Música guardada|الموسيقى المحفوظة
Remover|Remove|移除|हटाएँ|Eliminar|إزالة
Salvando músicas…|Saving music…|正在保存音乐…|गाने सहेजे जा रहे हैं…|Guardando música…|جارٍ حفظ الموسيقى…
Músicas salvas neste navegador.|Music saved in this browser.|音乐已保存在此浏览器中。|गाने इस ब्राउज़र में सहेजे गए।|Música guardada en este navegador.|حُفظت الموسيقى في هذا المتصفح.
Música removida do navegador.|Track removed from this browser.|曲目已从此浏览器移除。|गाना इस ब्राउज़र से हटा दिया गया।|Canción eliminada de este navegador.|أُزيل المقطع من هذا المتصفح.
Não foi possível remover a música salva.|Could not remove the saved track.|无法移除已保存的曲目。|सहेजा गया गाना हटाया नहीं जा सका।|No se pudo eliminar la canción guardada.|تعذّرت إزالة المقطع المحفوظ.
Não foi possível guardar as músicas neste navegador.|Could not save the music in this browser.|无法在此浏览器中保存音乐。|इस ब्राउज़र में गाने सहेजे नहीं जा सके।|No se pudo guardar la música en este navegador.|تعذّر حفظ الموسيقى في هذا المتصفح.
O armazenamento de músicas está indisponível neste navegador.|Music storage is unavailable in this browser.|此浏览器无法存储音乐。|इस ब्राउज़र में गानों का भंडारण उपलब्ध नहीं है।|El almacenamiento de música no está disponible en este navegador.|تخزين الموسيقى غير متاح في هذا المتصفح.
Limite de músicas salvas atingido. Os arquivos desta seleção ficam disponíveis só nesta sessão.|Saved music limit reached. These files are available for this session only.|已达到保存上限。本次选择的文件仅在当前会话中可用。|सहेजे गए गानों की सीमा पूरी हो गई। ये फ़ाइलें सिर्फ़ इस सत्र में उपलब्ध हैं।|Se alcanzó el límite de música guardada. Estos archivos solo estarán disponibles durante esta sesión.|بلغت الحد الأقصى للموسيقى المحفوظة. هذه الملفات متاحة خلال هذه الجلسة فقط.
Sem áudio|No audio|无音频|ऑडियो नहीं|Sin audio|لا يوجد صوت
Sem som|Muted|已静音|आवाज़ बंद है|Sin sonido|الصوت مكتوم
Ao vivo|Live|实时|लाइव|En directo|مباشر
Tocando|Playing|播放中|चल रहा है|Reproduciendo|قيد التشغيل
Escolher fonte de áudio|Choose an audio source|选择音频来源|ऑडियो स्रोत चुनें|Elegir fuente de audio|اختر مصدر الصوت
Escolha seu áudio|Choose your audio|选择你的音频|अपना ऑडियो चुनें|Elige tu audio|اختر الصوت
Tocando música de exemplo|Playing sample audio|正在播放示例音频|नमूना ऑडियो चल रहा है|Reproduciendo audio de ejemplo|يتم تشغيل صوت تجريبي
Usar meu áudio|Use my audio|使用我的音频|मेरा ऑडियो इस्तेमाल करें|Usar mi audio|استخدام صوتي
Escolher áudio|Choose audio|选择音频|ऑडियो चुनें|Elegir audio|اختر الصوت
Músicas de exemplo|Sample music|示例音乐|उदाहरण संगीत|Música de ejemplo|موسيقى تجريبية
Abrir arquivo|Open file|打开文件|फ़ाइल खोलें|Abrir archivo|فتح ملف
Áudio de aba ou do computador|Tab or computer audio|标签页或电脑音频|टैब या कंप्यूटर का ऑडियो|Audio de pestaña o del ordenador|صوت علامة تبويب أو الكمبيوتر
Microfone|Microphone|麦克风|माइक्रोफ़ोन|Micrófono|الميكروفون
Áudio compartilhado|Shared audio|共享音频|साझा ऑडियो|Audio compartido|صوت مشترك
Áudio do computador|Computer audio|电脑音频|कंप्यूटर का ऑडियो|Audio del ordenador|صوت الكمبيوتر
Arquivo do seu computador|File from your computer|电脑中的文件|आपके कंप्यूटर की फ़ाइल|Archivo de tu ordenador|ملف من جهازك
O som continua na fonte original|Sound keeps playing at the source|声音继续在来源处播放|आवाज़ मूल स्रोत पर चलती रहती है|El sonido sigue reproduciéndose en la fuente original|يستمر تشغيل الصوت في المصدر الأصلي
Desconectar áudio|Disconnect audio|断开音频|ऑडियो डिस्कनेक्ट करें|Desconectar audio|قطع اتصال الصوت
Exemplos|Samples|示例|उदाहरण|Ejemplos|أمثلة
Cipher · eletrônica|Cipher · electronic|Cipher · 电子|Cipher · इलेक्ट्रॉनिक|Cipher · electrónica|Cipher · موسيقى إلكترونية
Local Forecast · groove|Local Forecast · groove|Local Forecast · 律动|Local Forecast · ग्रूव|Local Forecast · groove|Local Forecast · إيقاع
Dream Culture · ambiente|Dream Culture · ambient|Dream Culture · 氛围音乐|Dream Culture · ऐम्बिएंट|Dream Culture · ambiental|Dream Culture · موسيقى محيطية
Tocar|Play|播放|चलाएँ|Reproducir|تشغيل
Você escolhe o que compartilhar. O áudio é analisado aqui, sem gravação.|You choose what to share. Audio is analyzed here without recording.|你可以选择共享内容。音频在此分析，不会被录制。|आप चुनते हैं कि क्या साझा करना है। ऑडियो का विश्लेषण यहीं होता है और उसे रिकॉर्ड नहीं किया जाता।|Tú eliges qué compartir. El audio se analiza aquí sin grabarse.|أنت تختار ما تشاركه. يُحلَّل الصوت هنا من دون تسجيل.
Visualizador|Visualizer|可视化工具|विज़ुअलाइज़र|Visualizador|عارض المؤثرات
Palco|Stage|舞台|मंच|Escenario|المسرح
Este visual encontrou um problema. Escolha outro.|This visual ran into a problem. Choose another one.|此视觉效果遇到问题。请选择其他效果。|इस दृश्य में समस्या आई। कोई दूसरा दृश्य चुनें।|Hubo un problema con este visual. Elige otro.|حدثت مشكلة في هذا العرض. اختر عرضًا آخر.
Preparando visual…|Preparing visual…|正在准备视觉效果…|दृश्य तैयार हो रहा है…|Preparando visual…|جارٍ تحضير المشهد…
Visual anterior · ←|Previous visual · ←|上一个视觉效果 · ←|पिछला दृश्य · ←|Visual anterior · ←|العرض السابق · ←
Próximo visual · →|Next visual · →|下一个视觉效果 · →|अगला दृश्य · →|Siguiente visual · →|العرض التالي · →
Percorrer variantes antes de trocar de visual|Browse variants before changing visuals|切换视觉效果前先浏览各个变体|दृश्य बदलने से पहले वेरिएंट देखें|Recorrer las variantes antes de cambiar de visual|استعرض الأنماط قبل تغيير العرض
Variante ou visual anterior|Previous variant or visual|上一个变体或视觉效果|पिछला वेरिएंट या दृश्य|Variante o visual anterior|النمط أو العرض السابق
Próxima variante ou visual|Next variant or visual|下一个变体或视觉效果|अगला वेरिएंट या दृश्य|Siguiente variante o visual|النمط أو العرض التالي
Visual anterior|Previous visual|上一个视觉效果|पिछला दृश्य|Visual anterior|العرض السابق
Próximo visual|Next visual|下一个视觉效果|अगला दृश्य|Siguiente visual|العرض التالي
Opção anterior|Previous option|上一个选项|पिछला विकल्प|Opción anterior|الخيار السابق
Próxima opção|Next option|下一个选项|अगला विकल्प|Siguiente opción|الخيار التالي
Fixar visual|Hold visual|固定视觉效果|दृश्य स्थिर रखें|Fijar visual|تثبيت العرض
Visual fixado|Visual held|视觉效果已固定|दृश्य स्थिर है|Visual fijado|العرض مثبت
Presets MilkDrop|MilkDrop presets|MilkDrop 预设|MilkDrop प्रीसेट|Presets de MilkDrop|إعدادات MilkDrop
Ver coleção completa no projectM|Browse the full collection on projectM|在 projectM 查看完整合集|projectM पर पूरा संग्रह देखें|Ver la colección completa en projectM|عرض المجموعة الكاملة على projectM
MilkDrop Lab|MilkDrop Lab|MilkDrop Lab|MilkDrop Lab|MilkDrop Lab|MilkDrop Lab
Abrir MilkDrop Lab|Open MilkDrop Lab|打开 MilkDrop Lab|MilkDrop Lab खोलें|Abrir MilkDrop Lab|افتح MilkDrop Lab
Adicionar arquivos .milk|Add .milk files|添加 .milk 文件|.milk फ़ाइलें जोड़ें|Añadir archivos .milk|إضافة ملفات ‎.milk
Entrar em contato|Get in touch|联系|संपर्क करें|Contactar|تواصل معنا
Troca automática|Automatic cycling|自动切换|अपने आप दृश्य बदलें|Cambio automático|التبديل التلقائي
Ⅱ Pausar troca|Ⅱ Pause cycling|Ⅱ 暂停切换|Ⅱ बदलाव रोकें|Ⅱ Pausar cambio|Ⅱ إيقاف التبديل مؤقتًا
▶ Retomar troca|▶ Resume cycling|▶ 继续切换|▶ बदलाव जारी रखें|▶ Reanudar cambio|▶ استئناف التبديل
Pausar troca de visuais|Pause visual cycling|暂停切换视觉效果|दृश्य बदलना रोकें|Pausar cambio de visuales|إيقاف تبديل العروض مؤقتًا
Retomar troca de visuais|Resume visual cycling|继续切换视觉效果|दृश्य बदलना जारी रखें|Reanudar cambio de visuales|استئناف تبديل العروض
Próximo visual aleatório|Next random visual|下一个随机视觉效果|अगला यादृच्छिक दृश्य|Siguiente visual al azar|العرض العشوائي التالي
Modo aleatório|Shuffle mode|随机播放模式|शफ़ल मोड|Modo aleatorio|وضع التبديل العشوائي
Carregar música|Load music|加载音乐|संगीत लोड करें|Cargar música|تحميل الموسيقى
Seu áudio nunca sai do seu computador|Your audio never leaves your computer|音频不会离开你的电脑|आपका ऑडियो आपके कंप्यूटर पर ही रहता है|Tu audio nunca sale de tu ordenador|لا يغادر الصوت جهاز الكمبيوتر
O áudio fica no seu dispositivo. Ele só é gravado quando você inicia uma gravação de vídeo.|Audio stays on your device. It is only recorded when you start recording a video.|音频保留在你的设备上。只有在你开始录制视频时才会录音。|ऑडियो आपके डिवाइस पर रहता है। इसे तभी रिकॉर्ड किया जाता है जब आप वीडियो रिकॉर्ड करना शुरू करते हैं।|El audio se queda en tu dispositivo y solo se graba cuando empiezas a grabar un vídeo.|يبقى الصوت على جهازك ولا يُسجّل إلا عندما تبدأ تسجيل فيديو.
Esconder controles|Hide controls|隐藏控件|कंट्रोल छिपाएँ|Ocultar controles|إخفاء عناصر التحكم
Esconder controles · H|Hide controls · H|隐藏控件 · H|कंट्रोल छिपाएँ · H|Ocultar controles · H|إخفاء عناصر التحكم · H
Visual aleatório|Random visual|随机视觉效果|कोई भी दृश्य|Visual aleatorio|عرض عشوائي
Um visual aleatório|Pick a random visual|选择随机视觉效果|कोई भी दृश्य चुनें|Elegir un visual al azar|اختر عرضًا عشوائيًا
Curtiu o visual atual?|Enjoying the current visual?|喜欢当前的视觉效果吗？|अभी का दृश्य पसंद आया?|¿Te gusta el visual actual?|هل أعجبك العرض الحالي؟
Sim|Yes|是|हाँ|Sí|نعم
Não|No|否|नहीं|No|لا
Escolha seu visual|Choose your visual|选择你的视觉效果|अपना दृश्य चुनें|Elige tu visual|اختر عرضك البصري
Visuais|Visuals|视觉效果|दृश्य|Visuales|العروض البصرية
VISUAIS|VISUALS|视觉效果|दृश्य|VISUALES|العروض البصرية
Favoritar visual|Favorite visual|收藏视觉效果|दृश्य पसंदीदा में जोड़ें|Marcar visual como favorito|إضافة العرض إلى المفضلة
Tela cheia · F|Fullscreen · F|全屏 · F|पूरी स्क्रीन · F|Pantalla completa · F|ملء الشاشة · F
Tela cheia|Fullscreen|全屏|पूरी स्क्रीन|Pantalla completa|ملء الشاشة
Sair da tela cheia|Exit fullscreen|退出全屏|पूरी स्क्रीन से बाहर निकलें|Salir de pantalla completa|الخروج من ملء الشاشة
Sair da tela cheia · Esc|Exit fullscreen · Esc|退出全屏 · Esc|पूरी स्क्रीन से बाहर निकलें · Esc|Salir de pantalla completa · Esc|الخروج من ملء الشاشة · Esc
Retomar áudio|Resume audio|恢复音频|ऑडियो फिर चलाएँ|Reanudar audio|استئناف الصوت
Fechar ajustes|Close settings|关闭设置|सेटिंग बंद करें|Cerrar ajustes|إغلاق الإعدادات
Concluir ×|Done ×|完成 ×|हो गया ×|Listo ×|تم ×
SEU JEITO|MAKE IT YOURS|你的风格|अपने अंदाज़ में|A TU MANERA|على طريقتك
Brinque com o visual.|Play with the visual.|调整视觉效果。|दृश्य के साथ प्रयोग करें।|Juega con el visual.|جرّب تعديل العرض البصري.
Movimento|Motion|运动|गति|Movimiento|الحركة
Brilho|Brightness|亮度|चमक|Brillo|السطوع
↻ Variar visual|↻ Vary visual|↻ 变换视觉效果|↻ दृश्य में बदलाव करें|↻ Variar visual|↻ تنويع العرض
Restaurar ajustes|Reset settings|重置设置|सेटिंग रीसेट करें|Restablecer ajustes|إعادة ضبط الإعدادات
Resposta ao som|Audio response|音频响应|ऑडियो की प्रतिक्रिया|Respuesta al sonido|الاستجابة للصوت
Ajustes de som|Sound settings|声音设置|आवाज़ की सेटिंग|Ajustes de sonido|إعدادات الصوت
Ganho|Gain|增益|गेन|Ganancia|الكسب
Suavização|Smoothing|平滑|स्मूदिंग|Suavizado|التنعيم
Curva de amplitude|Amplitude curve|振幅曲线|आयाम वक्र|Curva de amplitud|منحنى السعة
Raiz quadrada|Square root|平方根|वर्गमूल|Raíz cuadrada|جذر تربيعي
Logarítmica|Logarithmic|对数|लघुगणकीय|Logarítmica|لوغاريتمي
Linear|Linear|线性|रैखिक|Lineal|خطي
Renderização|Rendering|渲染|रेंडरिंग|Renderizado|التصيير
Trocar a qualidade reinicia o visual atual e mantém o áudio.|Changing quality restarts the current visual while keeping audio running.|调整质量会重启当前视觉效果，音频继续播放。|गुणवत्ता बदलने पर मौजूदा दृश्य फिर शुरू होगा और ऑडियो चलता रहेगा।|Cambiar la calidad reinicia el visual actual y mantiene el audio.|يُعيد تغيير الجودة بدء العرض الحالي مع استمرار الصوت.
Alta · resolução nativa + AA|High · native resolution + AA|高 · 原生分辨率 + 抗锯齿|उच्च · नेटिव रिज़ॉल्यूशन + AA|Alta · resolución nativa + AA|عالية · الدقة الأصلية + تنعيم الحواف
Ultra · supersampling 2×|Ultra · 2× supersampling|超高 · 2× 超采样|अल्ट्रा · 2× सुपर सैंपलिंग|Ultra · supermuestreo 2×|فائقة · أخذ عينات مضاعف 2×
Equilibrada|Balanced|均衡|संतुलित|Equilibrada|متوازنة
Mais leve|Performance|流畅|बेहतर प्रदर्शन|Rendimiento|أداء أسرع
Compressão log|Log compression|对数压缩|लॉग कम्प्रेशन|Compresión logarítmica|ضغط لوغاريتمي
Agrupamento|Frequency grouping|频率分组|आवृत्ति समूहीकरण|Agrupación|تجميع الترددات
Detalhe · 48 bandas|Detailed · 48 bands|精细 · 48 个频带|विस्तृत · 48 बैंड|Detalle · 48 bandas|مفصّل · 48 نطاقًا
Equilibrado · 24 bandas|Balanced · 24 bands|均衡 · 24 个频带|संतुलित · 24 बैंड|Equilibrado · 24 bandas|متوازن · 24 نطاقًا
Terços de oitava|Third-octave bands|三分之一倍频程|तिहाई ऑक्टेव|Tercios de octava|نطاقات ثلث الأوكتاف
Oitavas|Octaves|倍频程|ऑक्टेव|Octavas|أوكتافات
Graves / percussão|Bass / percussion|低音 / 打击乐|बास / तालवाद्य|Graves / percusión|صوت جهير / إيقاع
Vozes / harmônicos|Voices / harmonics|人声 / 泛音|स्वर / हार्मोनिक्स|Voces / armónicos|أصوات بشرية / توافقيات
Corte dos agudos|High-frequency cutoff|高频截止|उच्च आवृत्ति कटऑफ़|Corte de agudos|حد الترددات العالية
Resolução FFT|FFT resolution|FFT 分辨率|FFT रिज़ॉल्यूशन|Resolución FFT|دقة FFT
Agrupamentos revelam regiões do som, não instrumentos isolados. O corte em 12 kHz evita bandas altas sem sinal.|Groups show frequency ranges in the sound. A 12 kHz cutoff avoids empty high-frequency bands.|分组显示声音的频率范围。12 kHz 截止可避开没有信号的高频带。|समूह ध्वनि की आवृत्ति सीमाएँ दिखाते हैं। 12 kHz की कटऑफ़ सीमा खाली उच्च-आवृत्ति बैंड छोड़ देती है।|Las agrupaciones muestran rangos de frecuencias del sonido. El corte a 12 kHz evita bandas altas sin señal.|تُظهر المجموعات نطاقات تردد الصوت. يستبعد حد 12 كيلوهرتز النطاقات العالية الخالية من الإشارة.
Editar bandas individualmente|Edit individual bands|逐个编辑频带|अलग-अलग बैंड संपादित करें|Editar bandas por separado|تعديل كل نطاق على حدة
De|From|从|से|Desde|من
até|to|到|तक|hasta|إلى
Sensibilidade|Sensitivity|灵敏度|संवेदनशीलता|Sensibilidad|الحساسية
frequência mínima|minimum frequency|最低频率|न्यूनतम आवृत्ति|frecuencia mínima|أدنى تردد
frequência máxima|maximum frequency|最高频率|अधिकतम आवृत्ति|frecuencia máxima|أقصى تردد
sensibilidade|sensitivity|灵敏度|संवेदनशीलता|sensibilidad|الحساسية
intensidade|intensity|强度|तीव्रता|intensidad|الشدة
Espectro e waveform|Spectrum and waveform|频谱与波形|स्पेक्ट्रम और वेवफ़ॉर्म|Espectro y forma de onda|طيف الترددات والشكل الموجي
Diagnóstico|Diagnostics|诊断|निदान|Diagnóstico|التشخيص
Sinal sintético|Synthetic signal|合成信号|कृत्रिम सिग्नल|Señal sintética|إشارة اصطناعية
Animação sem som|Silent animation|无声动画|बिना आवाज़ का ऐनिमेशन|Animación sin sonido|حركة بلا صوت
Laboratório em tela cheia|Fullscreen lab|全屏实验室|पूरी स्क्रीन में लैब|Laboratorio en pantalla completa|المختبر بملء الشاشة
Fechar editor|Close editor|关闭编辑器|संपादक बंद करें|Cerrar editor|إغلاق المحرر
Editor de presets|Preset editor|预设编辑器|प्रीसेट संपादक|Editor de presets|محرر الإعدادات المسبقة
SEU PRESET|YOUR PRESET|你的预设|आपका प्रीसेट|TU PRESET|إعدادك المسبق
Crie a partir daqui.|Make something here.|在这里开始创作。|यहाँ से बनाना शुरू करें।|Crea desde aquí.|ابدأ الإبداع من هنا.
＋ Novo|＋ New|＋ 新建|＋ नया|＋ Nuevo|＋ جديد
Recuperar rascunho|Restore draft|恢复草稿|ड्राफ़्ट वापस लाएँ|Recuperar borrador|استعادة المسودة
▶ Aplicar|▶ Apply|▶ 应用|▶ लागू करें|▶ Aplicar|▶ تطبيق
Baixar código JavaScript|Download JavaScript code|下载 JavaScript 代码|JavaScript कोड डाउनलोड करें|Descargar código JavaScript|تنزيل شيفرة JavaScript
Exportar .js|Export .js|导出 .js|.js एक्सपोर्ट करें|Exportar .js|تصدير .js
Importar .js|Import .js|导入 .js|.js इम्पोर्ट करें|Importar .js|استيراد .js
Editor de código p5.js|p5.js code editor|p5.js 代码编辑器|p5.js कोड संपादक|Editor de código p5.js|محرر شيفرة p5.js
Nome do seu preset|Your preset name|预设名称|आपके प्रीसेट का नाम|Nombre de tu preset|اسم إعدادك المسبق
Uma boa ideia começa aqui|A good idea starts here|好点子从这里开始|एक अच्छा विचार यहीं से शुरू होता है|Una buena idea empieza aquí|تبدأ الفكرة الجيدة من هنا
Salvar|Save|保存|सहेजें|Guardar|حفظ
Salvar cópia|Save a copy|保存副本|कॉपी सहेजें|Guardar una copia|حفظ نسخة
Carregar presets|Load presets|加载预设|प्रीसेट लोड करें|Cargar presets|تحميل الإعدادات المسبقة
Exportar biblioteca|Export library|导出库|लाइब्रेरी एक्सपोर्ट करें|Exportar biblioteca|تصدير المكتبة
Seed|Seed|随机种子|सीड|Semilla|البذرة العشوائية
Gerar outra seed|Generate another seed|生成新种子|नई सीड बनाएँ|Generar otra semilla|توليد بذرة أخرى
Editar no WebStorm / arquivo externo|Edit in WebStorm / external file|在 WebStorm 中编辑 / 外部文件|WebStorm / बाहरी फ़ाइल में संपादित करें|Editar en WebStorm / archivo externo|التحرير في WebStorm / ملف خارجي
Voltar ao visual.js|Return to visual.js|返回 visual.js|visual.js पर लौटें|Volver a visual.js|العودة إلى visual.js
Acompanhar alterações no arquivo|Watch for file changes|监测文件改动|फ़ाइल के बदलाव देखें|Seguir cambios en el archivo|مراقبة تغييرات الملف
Carregando arquivo…|Loading file…|正在加载文件…|फ़ाइल लोड हो रही है…|Cargando archivo…|جارٍ تحميل الملف…
API para suas ideias|API for your ideas|创作用 API|आपके विचारों के लिए API|API para tus ideas|واجهة برمجة لأفكارك
p → p5.js · a → som + interação · s → estado|p → p5.js · a → sound + interaction · s → state|p → p5.js · a → 声音与交互 · s → 状态|p → p5.js · a → ध्वनि और इंटरैक्शन · s → स्थिति|p → p5.js · a → sonido e interacción · s → estado|p → p5.js · a → الصوت والتفاعل · s → الحالة
O editor é o corpo de draw(p,a,s).|The editor contains the body of draw(p,a,s).|编辑器中的内容是 draw(p,a,s) 的函数体。|संपादक में draw(p,a,s) फ़ंक्शन की बॉडी है।|El editor contiene el cuerpo de draw(p,a,s).|يحتوي المحرر على جسم الدالة draw(p,a,s).
Salvar guarda o código neste navegador.|Save stores the code in this browser.|保存会将代码保存在此浏览器中。|सहेजें बटन कोड को इसी ब्राउज़र में रखता है।|Guardar almacena el código en este navegador.|يحفظ زر الحفظ الشيفرة في هذا المتصفح.
Exportar biblioteca cria um backup em JSON.|Export library creates a JSON backup.|导出库会创建 JSON 备份。|लाइब्रेरी एक्सपोर्ट करने पर JSON बैकअप बनता है।|Exportar biblioteca crea una copia de seguridad en JSON.|يُنشئ تصدير المكتبة نسخة احتياطية بتنسيق JSON.
Fechar biblioteca|Close library|关闭预设库|लाइब्रेरी बंद करें|Cerrar biblioteca|إغلاق المكتبة
Biblioteca de visuais|Visual library|视觉效果库|दृश्य लाइब्रेरी|Biblioteca de visuales|مكتبة العروض
Sua sessão.|Your session.|你的会话。|आपका सत्र।|Tu sesión.|جلستك.
Preset anterior|Previous preset|上一个预设|पिछला प्रीसेट|Preset anterior|الإعداد السابق
Preset|Preset|预设|प्रीसेट|Preset|إعداد مسبق
Próximo preset|Next preset|下一个预设|अगला प्रीसेट|Siguiente preset|الإعداد التالي
DEIXA ROLAR|LET IT PLAY|自动播放|चलने दें|DÉJALO SONAR|اتركه يعمل
Troca automática de visuais.|Visuals change automatically.|自动切换视觉效果。|दृश्य अपने आप बदलते हैं।|Los visuales cambian automáticamente.|تبديل العروض البصرية تلقائيًا.
⇄ Shuffle: desligado|⇄ Shuffle off|⇄ 随机播放已关闭|⇄ शफ़ल बंद है|⇄ Aleatorio desactivado|⇄ التبديل العشوائي متوقف
Troca automática: desligada|Automatic cycling off|自动切换已关闭|अपने आप बदलाव बंद हैं|Cambio automático desactivado|التبديل التلقائي متوقف
Troca automática: ligada|Automatic cycling on|自动切换已开启|अपने आप बदलाव चालू हैं|Cambio automático activado|التبديل التلقائي مفعّل
Ajustar a sequência|Sequence settings|序列设置|क्रम की सेटिंग|Ajustar la secuencia|ضبط التسلسل
Tempo base|Base interval|基本间隔|मूल अंतराल|Intervalo base|الفاصل الزمني الأساسي
Dinâmico · seguir a música|Dynamic · follow the music|动态 · 跟随音乐|डायनमिक · संगीत के साथ|Dinámico · seguir la música|ديناميكي · يتبع الموسيقى
15 segundos|15 seconds|15 秒|15 सेकंड|15 segundos|15 ثانية
30 segundos|30 seconds|30 秒|30 सेकंड|30 segundos|30 ثانية
1 minuto|1 minute|1 分钟|1 मिनट|1 minuto|دقيقة واحدة
1 min 30|1 min 30 sec|1 分 30 秒|1 मिनट 30 सेकंड|1 min 30 s|دقيقة و30 ثانية
5 minutos|5 minutes|5 分钟|5 मिनट|5 minutos|5 دقائق
10 minutos|10 minutes|10 分钟|10 मिनट|10 minutos|10 دقائق
30 minutos|30 minutes|30 分钟|30 मिनट|30 minutos|30 دقيقة
Dinâmico acompanha as frases da música, sem contagem fixa. Nos demais modos, o tempo escolhido é respeitado.|Dynamic mode follows musical phrases. Other modes use your chosen interval.|动态模式跟随乐句。其他模式使用你选择的时间间隔。|डायनमिक मोड संगीत के फ़्रेज़ के साथ बदलता है। बाकी मोड चुना हुआ अंतराल इस्तेमाल करते हैं।|El modo dinámico sigue las frases musicales. Los otros modos usan el intervalo elegido.|يتبع الوضع الديناميكي الجمل الموسيقية. تستخدم الأوضاع الأخرى الفاصل الذي تختاره.
Variar agrupamento e escala|Vary band grouping and scale|变换频带分组和比例|बैंड समूह और स्केल बदलें|Variar agrupación y escala|تنويع تجميع النطاقات والمقياس
Buscar um visual…|Search visuals…|搜索视觉效果…|दृश्य खोजें…|Buscar un visual…|ابحث عن عرض بصري…
Buscar presets|Search presets|搜索预设|प्रीसेट खोजें|Buscar presets|البحث عن إعدادات مسبقة
Filtrar coleção|Filter collection|筛选集合|संग्रह फ़िल्टर करें|Filtrar colección|تصفية المجموعة
Todos os climas|All moods|所有氛围|सभी मूड|Todos los ambientes|كل الأجواء
Favoritos|Favorites|收藏|पसंदीदा|Favoritos|المفضلة
Orgânicos e psicodélicos|Organic and psychedelic|有机与迷幻|ऑर्गैनिक और साइकेडेलिक|Orgánicos y psicodélicos|عضوية وحالمة
Geometria e moiré|Geometry and moiré|几何与摩尔纹|ज्यामिति और मोइरे|Geometría y muaré|أشكال هندسية وتموّجات مواريه
Mundos e viagens|Worlds and journeys|世界与旅程|दुनिया और यात्राएँ|Mundos y viajes|عوالم ورحلات
Lounge e ambientes|Lounge and ambient|休闲与氛围|लाउंज और ऐम्बिएंट|Lounge y ambiental|استرخاء وأجواء محيطية
Ciência e fractais|Science and fractals|科学与分形|विज्ञान और फ्रैक्टल|Ciencia y fractales|علوم وكسوريات
Clássicos AVS|AVS classics|AVS 经典|AVS क्लासिक|Clásicos de AVS|كلاسيكيات AVS
Meus presets|My presets|我的预设|मेरे प्रीसेट|Mis presets|إعداداتي المسبقة
Seus presets|Your presets|你的预设|आपके प्रीसेट|Tus presets|إعداداتك المسبقة
Orgânico|Organic|有机|ऑर्गैनिक|Orgánico|عضوي
Geometria|Geometry|几何|ज्यामिति|Geometría|هندسة
Mundos|Worlds|世界|दुनिया|Mundos|عوالم
Lounge|Lounge|休闲|लाउंज|Lounge|استرخاء
Ciência|Science|科学|विज्ञान|Ciencia|علوم
SEU EXPERIMENTO|YOUR EXPERIMENT|你的实验|आपका प्रयोग|TU EXPERIMENTO|تجربتك
Novo preset|New preset|新建预设|नया प्रीसेट|Nuevo preset|إعداد مسبق جديد
Na sessão|In session|加入会话|सत्र में|En la sesión|ضمن الجلسة
Ativos no shuffle|Active in shuffle|已加入随机播放|शफ़ल में शामिल|Activos en aleatorio|العروض المشاركة في التبديل
Ativar todos|Enable all|全部启用|सभी चालू करें|Activar todos|تفعيل الكل
Limpar|Clear|清除|साफ़ करें|Limpiar|مسح
Nenhum visual encontrado. Experimente outro termo.|No visuals found. Try another search term.|未找到视觉效果。请尝试其他关键词。|कोई दृश्य नहीं मिला। कोई दूसरा शब्द आज़माएँ।|No se encontraron visuales. Prueba otro término.|لم يُعثر على عرض. جرّب كلمة بحث مختلفة.
＋ Criar meu próprio preset|＋ Create my own preset|＋ 创建我的预设|＋ अपना प्रीसेट बनाएँ|＋ Crear mi propio preset|＋ أنشئ إعدادي المسبق
SEU SOM, SEU VISUAL|YOUR SOUND, YOUR VISUAL|你的声音，你的视觉效果|आपकी ध्वनि, आपका दृश्य|TU SONIDO, TU VISUAL|صوتك، عرضك
Compartilhe o som que está tocando.|Share the sound that's playing.|共享正在播放的声音。|चल रही आवाज़ साझा करें।|Comparte el sonido que está sonando.|شارك الصوت الذي تستمع إليه.
Fechar ajuda de áudio|Close audio help|关闭音频帮助|ऑडियो सहायता बंद करें|Cerrar ayuda de audio|إغلاق مساعدة الصوت
Compartilhar áudio|Share audio|共享音频|ऑडियो साझा करें|Compartir audio|مشاركة الصوت
Aba do navegador|Browser tab|浏览器标签页|ब्राउज़र टैब|Pestaña del navegador|علامة تبويب في المتصفح
Tela inteira|Entire Screen|整个屏幕|पूरी स्क्रीन|Pantalla entera|الشاشة بأكملها
Sua música tocando|Your music playing|正在播放你的音乐|आपका संगीत चल रहा है|Tu música sonando|موسيقاك قيد التشغيل
Compartilhar|Share|共享|साझा करें|Compartir|مشاركة
Compartilhar visual|Share visual|分享视觉效果|दृश्य साझा करें|Compartir visual|مشاركة المشهد
Gravar visual com áudio|Record visual with audio|录制视觉效果和音频|दृश्य को ऑडियो के साथ रिकॉर्ड करें|Grabar visual con audio|تسجيل المشهد مع الصوت
Parar e baixar|Stop and download|停止并下载|रोकें और डाउनलोड करें|Detener y descargar|إيقاف التسجيل والتنزيل
Gravar visual com áudio em {format}|Record visual with audio as {format}|将视觉效果和音频录制为 {format}|दृश्य को ऑडियो के साथ {format} में रिकॉर्ड करें|Grabar visual con audio en {format}|تسجيل المشهد مع الصوت بصيغة {format}
Parar e baixar {format}|Stop and download {format}|停止并下载 {format}|रोकें और {format} डाउनलोड करें|Detener y descargar {format}|إيقاف التسجيل وتنزيل ملف {format}
O vídeo inclui o áudio ativo e a marca putsputs. Os controles ficam de fora.|The video includes the active audio and the putsputs watermark. Controls stay out of the video.|视频包含当前音频和 putsputs 水印，不包含控件。|वीडियो में चालू ऑडियो और putsputs वॉटरमार्क शामिल हैं। कंट्रोल दिखाई नहीं देते।|El vídeo incluye el audio activo y la marca de agua de putsputs. Los controles quedan fuera.|يشمل الفيديو الصوت النشط وعلامة putsputs المائية من دون عناصر التحكم.
Este navegador não oferece gravação em MP4.|This browser cannot record MP4 video.|此浏览器不支持录制 MP4 视频。|यह ब्राउज़र MP4 वीडियो रिकॉर्ड नहीं कर सकता।|Este navegador no permite grabar en MP4.|لا يدعم هذا المتصفح التسجيل بصيغة MP4.
Gravação indisponível|Recording unavailable|无法录制|रिकॉर्डिंग उपलब्ध नहीं है|Grabación no disponible|التسجيل غير متاح
Este navegador não permite gravar vídeo.|This browser cannot record video.|此浏览器不支持录制视频。|इस ब्राउज़र में वीडियो रिकॉर्ड नहीं किया जा सकता।|Este navegador no permite grabar vídeo.|لا يدعم هذا المتصفح تسجيل الفيديو.
Este navegador não permite capturar a imagem do visual.|This browser cannot capture the visual for recording.|此浏览器无法捕获要录制的画面。|यह ब्राउज़र रिकॉर्डिंग के लिए दृश्य कैप्चर नहीं कर सकता।|Este navegador no permite capturar la imagen del visual.|لا يدعم هذا المتصفح التقاط المشهد لتسجيله.
Este navegador não permite incluir o áudio na gravação.|This browser cannot include audio in the recording.|此浏览器无法在录制时加入音频。|यह ब्राउज़र रिकॉर्डिंग में ऑडियो शामिल नहीं कर सकता।|Este navegador no permite incluir audio en la grabación.|لا يدعم هذا المتصفح تضمين الصوت في التسجيل.
Este navegador não oferece um formato compatível para gravar vídeo com áudio.|This browser has no compatible format for recording video with audio.|此浏览器没有可同时录制视频和音频的兼容格式。|इस ब्राउज़र में ऑडियो के साथ वीडियो रिकॉर्ड करने के लिए कोई संगत फ़ॉर्मैट नहीं है।|Este navegador no ofrece un formato compatible para grabar vídeo con audio.|لا يوفّر هذا المتصفح صيغة متوافقة لتسجيل الفيديو مع الصوت.
Retome o visual para gravar.|Resume the visual to start recording.|请先恢复播放再录制。|रिकॉर्ड करने के लिए दृश्य फिर से चलाएँ।|Reanuda el visual para grabar.|استأنف تشغيل المشهد لبدء التسجيل.
Reconecte a fonte de áudio nesta aba para gravar.|Reconnect the audio source in this tab to record.|请在此标签页中重新连接音频源后再录制。|रिकॉर्ड करने के लिए इस टैब में ऑडियो स्रोत को फिर से कनेक्ट करें।|Vuelve a conectar la fuente de audio en esta pestaña para grabar.|أعد توصيل مصدر الصوت في علامة التبويب هذه لبدء التسجيل.
Não foi possível gravar o vídeo. Tente novamente.|Could not record the video. Try again.|无法录制视频，请重试。|वीडियो रिकॉर्ड नहीं हो सका। फिर से कोशिश करें।|No se pudo grabar el vídeo. Vuelve a intentarlo.|تعذّر تسجيل الفيديو. حاول مرة أخرى.
Baixar {format}|Download {format}|下载 {format}|{format} डाउनलोड करें|Descargar {format}|تنزيل {format}
Selecionar e copiar nome do visual|Select and copy the visual name|选择并复制视觉效果名称|दृश्य का नाम चुनें और कॉपी करें|Seleccionar y copiar el nombre del visual|تحديد اسم المشهد ونسخه
Nome copiado|Name copied|名称已复制|नाम कॉपी किया गया|Nombre copiado|تم نسخ الاسم
Nome selecionado para copiar|Name selected for copying|已选中名称以便复制|कॉपी करने के लिए नाम चुना गया|Nombre seleccionado para copiar|تم تحديد الاسم للنسخ
Link copiado|Link copied|链接已复制|लिंक कॉपी किया गया|Enlace copiado|تم نسخ الرابط
Copie o link do visual:|Copy the visual link:|复制视觉效果链接：|दृश्य का लिंक कॉपी करें:|Copia el enlace del visual:|انسخ رابط المشهد:
Escolha um visual integrado para compartilhar.|Choose a built-in visual to share.|选择一个内置视觉效果进行分享。|साझा करने के लिए कोई अंतर्निहित दृश्य चुनें।|Elige un visual integrado para compartir.|اختر مشهدًا مدمجًا لمشاركته.
Escolha a fonte.|Choose a source.|选择来源。|स्रोत चुनें।|Elige la fuente.|اختر المصدر.
Uma aba com música costuma ser a opção mais simples. Para som do PC, escolha a tela inteira quando o navegador oferecer áudio.|A tab playing music is usually easiest. For computer audio, choose the entire screen if your browser offers audio sharing.|播放音乐的标签页通常是最简单的选择。要共享电脑声音，请在浏览器支持共享音频时选择整个屏幕。|संगीत चलाने वाला टैब आम तौर पर सबसे आसान विकल्प है। कंप्यूटर की आवाज़ के लिए, अगर ब्राउज़र ऑडियो साझा करने देता है तो पूरी स्क्रीन चुनें।|Una pestaña con música suele ser la opción más sencilla. Para el sonido del ordenador, elige la pantalla entera si el navegador permite compartir audio.|غالبًا ما يكون اختيار علامة تبويب تشغّل الموسيقى هو الأبسط. لمشاركة صوت الجهاز اختر الشاشة بأكملها إذا أتاح المتصفح مشاركة الصوت.
Marque “Compartilhar áudio”.|Check “Share audio”.|勾选“共享音频”。|“ऑडियो साझा करें” चुनें।|Marca «Compartir audio».|فعّل «مشاركة الصوت».
A opção aparece no seletor do navegador.|You'll find the option in your browser's picker.|该选项在浏览器的共享选择器中。|यह विकल्प ब्राउज़र के चयन संवाद में दिखता है।|La opción aparece en el selector del navegador.|يظهر الخيار في نافذة الاختيار في المتصفح.
Confirme e curta.|Confirm and enjoy.|确认后即可欣赏。|पुष्टि करें और आनंद लें।|Confirma y disfruta.|أكّد واستمتع.
O visual recebe o som aqui, na própria página.|The visual gets its sound right here on the page.|视觉效果会在此页面接收音频。|दृश्य को इसी पेज पर आवाज़ मिलती है।|El visual recibe el sonido aquí mismo, en esta página.|يستقبل العرض الصوت هنا في الصفحة نفسها.
A ilustração é um guia. O seletor real será aberto pelo seu navegador; o site usa somente o áudio e não grava sua tela.|The illustration is a guide. Your browser opens the actual picker. This site uses only audio and does not record your screen.|插图仅供参考。浏览器会打开实际的共享选择器。本站只使用音频，不录制屏幕。|यह चित्र एक मार्गदर्शिका है। असली चयन संवाद आपका ब्राउज़र खोलेगा। यह साइट केवल ऑडियो इस्तेमाल करती है और आपकी स्क्रीन रिकॉर्ड नहीं करती।|La ilustración es una guía. Tu navegador abrirá el selector real. El sitio solo usa el audio y no graba tu pantalla.|الصورة توضيحية. يفتح المتصفح نافذة الاختيار الفعلية. يستخدم الموقع الصوت فقط ولا يسجل الشاشة.
O Firefox pode compartilhar a imagem sem fornecer áudio. Se isso acontecer, use um arquivo local, o microfone ou abra o site no Chrome/Edge para tentar capturar o som do PC.|Firefox may share the picture without audio. If that happens, use a local file, use the microphone, or open the site in Chrome or Edge to try capturing computer audio.|Firefox 可能只共享画面，不提供音频。如果遇到这种情况，请使用本地文件、麦克风，或在 Chrome 或 Edge 中打开本站以尝试捕获电脑音频。|Firefox वीडियो साझा कर सकता है लेकिन ऑडियो नहीं भी दे सकता है। ऐसे में स्थानीय फ़ाइल या माइक्रोफ़ोन इस्तेमाल करें, या कंप्यूटर का ऑडियो कैप्चर करने के लिए साइट को Chrome या Edge में खोलें।|Firefox puede compartir la imagen sin audio. Si ocurre, usa un archivo local o el micrófono, o abre el sitio en Chrome o Edge para intentar capturar el sonido del ordenador.|قد يشارك Firefox الصورة دون الصوت. إذا حدث ذلك، استخدم ملفًا محليًا أو الميكروفون، أو افتح الموقع في Chrome أو Edge لتجربة التقاط صوت الكمبيوتر.
Abrir versão HTTPS|Open HTTPS version|打开 HTTPS 版本|HTTPS संस्करण खोलें|Abrir versión HTTPS|افتح نسخة HTTPS
Abra o site por HTTPS para compartilhar áudio ou use um arquivo de música.|Open the HTTPS version to share audio, or use a music file.|请通过 HTTPS 打开网站以共享音频，或使用音乐文件。|ऑडियो साझा करने के लिए HTTPS साइट खोलें या संगीत फ़ाइल इस्तेमाल करें।|Abre la versión HTTPS para compartir audio o usa un archivo de música.|افتح الموقع عبر HTTPS لمشاركة الصوت، أو استخدم ملفًا موسيقيًا.
Este navegador não oferece captura de tela. Use um arquivo ou tente compartilhar uma aba no Chrome ou Edge de computador.|This browser cannot capture a screen. Open a file or try sharing a tab in desktop Chrome or Edge.|此浏览器不支持屏幕捕获。请打开文件，或尝试在桌面版 Chrome 或 Edge 中共享标签页。|यह ब्राउज़र स्क्रीन कैप्चर नहीं कर सकता। फ़ाइल खोलें या डेस्कटॉप Chrome या Edge में टैब साझा करके देखें।|Este navegador no ofrece captura de pantalla. Abre un archivo o intenta compartir una pestaña en Chrome o Edge de escritorio.|لا يدعم هذا المتصفح التقاط الشاشة. افتح ملفًا أو جرّب مشاركة تبويب في Chrome أو Edge على الكمبيوتر.
Este navegador não oferece captura por microfone. Você pode abrir um arquivo de música.|This browser cannot capture microphone audio. You can open a music file.|此浏览器不支持麦克风录音。你可以打开音乐文件。|यह ब्राउज़र माइक्रोफ़ोन ऑडियो कैप्चर नहीं कर सकता। आप संगीत फ़ाइल खोल सकते हैं।|Este navegador no ofrece captura por micrófono. Puedes abrir un archivo de música.|لا يدعم هذا المتصفح التقاط الصوت من الميكروفون. يمكنك فتح ملف موسيقي.
A fonte veio sem áudio. Escolha uma aba com som e marque “Compartilhar áudio” no seletor. Para som de todo o PC, use “Tela inteira” se ela oferecer essa opção.|The source came through without audio. Pick a tab playing sound and check “Share audio”. To share all computer sound, select “Entire screen” if it offers audio sharing.|来源未提供音频。请选择正在播放声音的标签页，并勾选“共享音频”。要共享电脑所有声音，请在支持时选择“整个屏幕”。|स्रोत से ऑडियो नहीं मिला। आवाज़ चला रहा टैब चुनें और “ऑडियो साझा करें” चुनें। पूरे कंप्यूटर की आवाज़ के लिए, विकल्प मिलने पर “पूरी स्क्रीन” चुनें।|La fuente llegó sin audio. Elige una pestaña con sonido y marca «Compartir audio». Para compartir todo el sonido del ordenador, elige «Pantalla entera» si ofrece esa opción.|وصل المصدر من دون صوت. اختر تبويبًا يشغّل صوتًا وفعّل خيار «مشاركة الصوت» في نافذة الاختيار. لمشاركة كل أصوات الكمبيوتر، اختر «الشاشة بالكامل» إذا كان خيار مشاركة الصوت متاحًا.
O microfone não forneceu áudio. Confira o dispositivo de entrada nas configurações do navegador.|The microphone didn't provide audio. Check the input device in your browser settings.|麦克风未提供音频。请在浏览器设置中检查输入设备。|माइक्रोफ़ोन से ऑडियो नहीं मिला। ब्राउज़र की सेटिंग में इनपुट डिवाइस जाँचें।|El micrófono no proporcionó audio. Comprueba el dispositivo de entrada en los ajustes del navegador.|لم يرسل الميكروفون أي صوت. تحقّق من جهاز الإدخال في إعدادات المتصفح.
O compartilhamento foi cancelado ou bloqueado. Reabra o seletor para tentar novamente.|Sharing was canceled or blocked. Reopen the picker to try again.|共享已取消或被阻止。请重新打开选择器再试。|शेयरिंग रद्द हुई या रोक दी गई। फिर से कोशिश करने के लिए चयन संवाद खोलें।|Se canceló o bloqueó el uso compartido. Vuelve a abrir el selector para intentarlo de nuevo.|أُلغيت المشاركة أو حُجبت. افتح نافذة الاختيار مرة أخرى للمحاولة.
O acesso ao microfone foi cancelado ou bloqueado. Confira a permissão do site no navegador.|Microphone access was canceled or blocked. Check this site's permissions in your browser.|麦克风访问已取消或被阻止。请检查浏览器中的网站权限。|माइक्रोफ़ोन की अनुमति रद्द हुई या रोकी गई। ब्राउज़र में साइट की अनुमतियाँ जाँचें।|Se canceló o bloqueó el acceso al micrófono. Comprueba los permisos del sitio en tu navegador.|أُلغي الوصول إلى الميكروفون أو حُجب. تحقّق من أذونات هذا الموقع في المتصفح.
Deixe esta aba em primeiro plano e clique novamente para compartilhar.|Bring this tab to the foreground and click again to share.|将此标签页切到前台，然后再次点击以共享。|इस टैब को सामने लाएँ और साझा करने के लिए फिर क्लिक करें।|Pon esta pestaña en primer plano y vuelve a pulsar para compartir.|انتقل إلى هذا التبويب وانقر مجددًا للمشاركة.
Não foi possível acessar a fonte de áudio. Confira as permissões no sistema ou tente outra fonte.|Couldn't access the audio source. Check system permissions or try another source.|无法访问音频来源。请检查系统权限或尝试其他来源。|ऑडियो स्रोत तक पहुँच नहीं मिली। सिस्टम की अनुमतियाँ जाँचें या दूसरा स्रोत आज़माएँ।|No se pudo acceder a la fuente de audio. Comprueba los permisos del sistema o prueba otra fuente.|تعذّر الوصول إلى مصدر الصوت. تحقّق من أذونات النظام أو جرّب مصدرًا آخر.
Nenhuma fonte disponível. Tente outra fonte ou abra um arquivo de música.|No source available. Try another source or open a music file.|无可用来源。请尝试其他来源或打开音乐文件。|कोई स्रोत उपलब्ध नहीं है। दूसरा स्रोत आज़माएँ या संगीत फ़ाइल खोलें।|No hay fuentes disponibles. Prueba otra fuente o abre un archivo de música.|لا يوجد مصدر متاح. جرّب مصدرًا آخر أو افتح ملفًا موسيقيًا.
Não foi possível iniciar a captura. Tente novamente ou use um arquivo de música.|Couldn't start capture. Try again or use a music file.|无法开始捕获。请重试或使用音乐文件。|कैप्चर शुरू नहीं हुआ। फिर कोशिश करें या संगीत फ़ाइल इस्तेमाल करें।|No se pudo iniciar la captura. Inténtalo de nuevo o usa un archivo de música.|تعذّر بدء الالتقاط. حاول مرة أخرى أو استخدم ملفًا موسيقيًا.
O Firefox pode abrir o seletor sem oferecer áudio. Se a opção não aparecer, use um arquivo de música ou tente compartilhar no Chrome ou Edge de computador.|Firefox may open the picker without an audio option. If it is missing, open a music file or try sharing in desktop Chrome or Edge.|Firefox 打开的选择器可能不提供音频选项。如果没有该选项，请打开音乐文件，或尝试在桌面版 Chrome 或 Edge 中共享。|Firefox में चयन संवाद ऑडियो का विकल्प दिखाए बिना खुल सकता है। विकल्प न मिले तो संगीत फ़ाइल खोलें या डेस्कटॉप Chrome या Edge में शेयर करके देखें।|Firefox puede abrir el selector sin ofrecer audio. Si la opción no aparece, abre un archivo de música o prueba compartir en Chrome o Edge de escritorio.|قد يفتح Firefox نافذة الاختيار من دون خيار مشاركة الصوت. إذا لم يظهر الخيار، فافتح ملفًا موسيقيًا أو جرّب المشاركة في Chrome أو Edge على الكمبيوتر.
Compartilhamento encerrado. Selecione a fonte para reconectar.|Sharing ended. Select the source to reconnect.|共享已结束。请选择来源以重新连接。|शेयरिंग समाप्त हुई। दोबारा कनेक्ट करने के लिए स्रोत चुनें।|Compartición finalizada. Selecciona la fuente para volver a conectar.|انتهت المشاركة. اختر المصدر لإعادة الاتصال.
A fonte está temporariamente sem áudio.|The source is temporarily silent.|来源暂时没有声音。|स्रोत में फ़िलहाल आवाज़ नहीं है।|La fuente está temporalmente en silencio.|المصدر صامت مؤقتًا.
Áudio conectado. Aguardando som na fonte.|Audio connected. Waiting for sound from the source.|音频已连接，正在等待来源发出声音。|ऑडियो कनेक्ट है। स्रोत से आवाज़ आने की प्रतीक्षा है।|Audio conectado. Esperando sonido de la fuente.|تم توصيل الصوت. بانتظار صدور صوت من المصدر.
Recebendo áudio da fonte.|Receiving audio from the source.|正在接收来源的音频。|स्रोत से ऑडियो मिल रहा है।|Recibiendo audio de la fuente.|جارٍ استقبال الصوت من المصدر.
A música terminou.|The music ended.|音乐已播放完毕。|संगीत समाप्त हुआ।|La música terminó.|انتهى تشغيل الموسيقى.
Reprodução pausada.|Playback paused.|播放已暂停。|प्लेबैक रुका हुआ है।|Reproducción en pausa.|التشغيل متوقف مؤقتًا.
Reprodução ativa.|Playback active.|正在播放。|प्लेबैक चल रहा है।|Reproducción activa.|التشغيل جارٍ.
Clique em Retomar áudio.|Click Resume audio.|请点击恢复音频。|ऑडियो फिर चलाएँ पर क्लिक करें।|Pulsa Reanudar audio.|انقر على «استئناف الصوت».
Prévia visual sem som.|Silent visual preview.|无声视觉预览。|बिना आवाज़ का दृश्य पूर्वावलोकन।|Vista previa visual sin sonido.|معاينة مرئية صامتة.
Demonstração com sinal sintético.|Synthetic signal demo.|合成信号演示。|कृत्रिम सिग्नल का डेमो।|Demostración con señal sintética.|عرض تجريبي بإشارة اصطناعية.
Captura inativa.|Capture inactive.|捕获未开启。|कैप्चर बंद है।|Captura inactiva.|الالتقاط غير نشط.
A animação pode pausar quando a aba fica em segundo plano.|The animation may pause when the tab is in the background.|标签页在后台时，动画可能暂停。|टैब बैकग्राउंड में होने पर ऐनिमेशन रुक सकता है।|La animación puede pausarse cuando la pestaña queda en segundo plano.|قد تتوقف الرسوم المتحركة مؤقتًا عندما ينتقل التبويب إلى الخلفية.
Não foi possível retomar o áudio. Selecione a fonte para reconectar.|Couldn't resume audio. Select the source to reconnect.|无法恢复音频。请选择来源以重新连接。|ऑडियो फिर नहीं चल सका। दोबारा कनेक्ट करने के लिए स्रोत चुनें।|No se pudo reanudar el audio. Selecciona la fuente para volver a conectar.|تعذّر استئناف الصوت. اختر المصدر لإعادة الاتصال.
Não foi possível tocar este som. Tente outro.|Couldn’t play this sound. Try another one.|无法播放此声音。请尝试其他声音。|यह ध्वनि नहीं चल सकी। कोई और आज़माएँ।|No se pudo reproducir este sonido. Prueba con otro.|تعذّر تشغيل هذا الصوت. جرّب صوتًا آخر.
Não foi possível tocar. Escolha outra música de exemplo.|Couldn't play. Choose another sample track.|无法播放。请选择其他示例曲目。|संगीत नहीं चला। कोई और उदाहरण गीत चुनें।|No se pudo reproducir. Elige otra pista de ejemplo.|تعذّر التشغيل. اختر مقطعًا تجريبيًا آخر.
Não foi possível retomar a reprodução. Selecione uma música para tentar novamente.|Couldn't resume playback. Select a track to try again.|无法恢复播放。请选择歌曲重试。|प्लेबैक जारी नहीं हो सका। फिर कोशिश करने के लिए गीत चुनें।|No se pudo reanudar la reproducción. Elige una pista para intentarlo de nuevo.|تعذّر استئناف التشغيل. اختر مقطعًا للمحاولة مرة أخرى.
A conexão com a janela de captura está indisponível. Compartilhe áudio diretamente nesta página.|The capture window connection is unavailable. Share audio directly on this page.|无法连接捕获窗口。请直接在此页面共享音频。|कैप्चर विंडो से कनेक्शन उपलब्ध नहीं है। इसी पेज पर सीधे ऑडियो साझा करें।|La conexión con la ventana de captura no está disponible. Comparte el audio directamente en esta página.|الاتصال بنافذة الالتقاط غير متاح. شارك الصوت مباشرة من هذه الصفحة.
Permita a abertura da janela de captura no navegador.|Allow the capture window to open in your browser.|请允许浏览器打开捕获窗口。|ब्राउज़र में कैप्चर विंडो खोलने की अनुमति दें।|Permite que el navegador abra la ventana de captura.|اسمح للمتصفح بفتح نافذة الالتقاط.
Na janela de captura, clique em Compartilhar áudio e deixe a janela aberta.|Click Share audio in the capture window and leave the window open.|请在捕获窗口中点击共享音频，然后保持窗口打开。|कैप्चर विंडो में ऑडियो साझा करें पर क्लिक करें और विंडो खुली रखें।|Pulsa Compartir audio en la ventana de captura y déjala abierta.|انقر على «مشاركة الصوت» في نافذة الالتقاط واتركها مفتوحة.
Se o áudio continuar pausado, clique em Retomar na janela de captura.|If audio stays paused, click Resume in the capture window.|如果音频仍暂停，请在捕获窗口中点击继续。|अगर ऑडियो रुका रहे, तो कैप्चर विंडो में जारी रखें पर क्लिक करें।|Si el audio sigue en pausa, pulsa Reanudar en la ventana de captura.|إذا ظل الصوت متوقفًا مؤقتًا، فانقر على «استئناف» في نافذة الالتقاط.
A janela de captura parou de responder. Selecione a fonte para reconectar.|The capture window stopped responding. Select the source to reconnect.|捕获窗口无响应。请选择来源以重新连接。|कैप्चर विंडो ने जवाब देना बंद कर दिया। दोबारा कनेक्ट करने के लिए स्रोत चुनें।|La ventana de captura dejó de responder. Selecciona la fuente para volver a conectar.|توقفت نافذة الالتقاط عن الاستجابة. اختر المصدر لإعادة الاتصال.
Compartilhamento encerrado. Abra a janela de captura para reconectar.|Sharing ended. Open the capture window to reconnect.|共享已结束。请打开捕获窗口以重新连接。|शेयरिंग समाप्त हुई। दोबारा कनेक्ट करने के लिए कैप्चर विंडो खोलें।|Compartición finalizada. Abre la ventana de captura para volver a conectar.|انتهت المشاركة. افتح نافذة الالتقاط لإعادة الاتصال.
Captura pausada. Clique em Retomar áudio.|Capture paused. Click Resume audio.|捕获已暂停。请点击恢复音频。|कैप्चर रुका है। ऑडियो फिर चलाएँ पर क्लिक करें।|Captura en pausa. Pulsa Reanudar audio.|الالتقاط متوقف مؤقتًا. انقر على «استئناف الصوت».
Captura persistente conectada.|Persistent capture connected.|持续捕获已连接。|लगातार कैप्चर कनेक्ट है।|Captura persistente conectada.|تم الاتصال بالالتقاط المستمر.
Abra o site por HTTPS para compartilhar áudio.|Open the HTTPS version to share audio.|请通过 HTTPS 打开网站以共享音频。|ऑडियो साझा करने के लिए HTTPS साइट खोलें।|Abre la versión HTTPS para compartir audio.|افتح الموقع عبر HTTPS لمشاركة الصوت.
A conexão com a janela está indisponível. Compartilhe áudio na página principal.|The window connection is unavailable. Share audio from the main page.|窗口连接不可用。请在主页面共享音频。|विंडो का कनेक्शन उपलब्ध नहीं है। मुख्य पेज पर ऑडियो साझा करें।|La conexión con la ventana no está disponible. Comparte audio en la página principal.|الاتصال بالنافذة غير متاح. شارك الصوت من الصفحة الرئيسية.
Este navegador não oferece acesso ao microfone.|This browser does not offer microphone access.|此浏览器不支持麦克风访问。|यह ब्राउज़र माइक्रोफ़ोन इस्तेमाल करने की अनुमति नहीं देता।|Este navegador no ofrece acceso al micrófono.|لا يتيح هذا المتصفح الوصول إلى الميكروفون.
Use Chrome ou Edge no computador ou abra um arquivo de música.|Use desktop Chrome or Edge, or open a music file.|请使用桌面版 Chrome 或 Edge，或打开音乐文件。|डेस्कटॉप Chrome या Edge इस्तेमाल करें या संगीत फ़ाइल खोलें।|Usa Chrome o Edge de escritorio o abre un archivo de música.|استخدم Chrome أو Edge على الكمبيوتر، أو افتح ملفًا موسيقيًا.
Nenhuma entrada de microfone disponível.|No microphone input available.|没有可用的麦克风输入。|माइक्रोफ़ोन इनपुट उपलब्ध नहीं है।|No hay ninguna entrada de micrófono disponible.|لا يوجد جهاز إدخال متاح للميكروفون.
Escolha uma aba com som e marque “Compartilhar áudio” no seletor.|Pick a tab playing sound and check “Share audio” in the picker.|请选择正在播放声音的标签页，并在选择器中勾选“共享音频”。|आवाज़ चला रहा टैब चुनें और चयन संवाद में “ऑडियो साझा करें” चुनें।|Elige una pestaña con sonido y marca «Compartir audio» en el selector.|اختر تبويبًا يشغّل صوتًا وفعّل خيار «مشاركة الصوت» في نافذة الاختيار.
Compartilhamento cancelado ou bloqueado. Abra o seletor para tentar novamente.|Sharing canceled or blocked. Open the picker to try again.|共享已取消或被阻止。请打开选择器再试。|शेयरिंग रद्द हुई या रोक दी गई। फिर से कोशिश करने के लिए चयन संवाद खोलें।|Se canceló o bloqueó el uso compartido. Abre el selector para intentarlo de nuevo.|أُلغيت المشاركة أو حُجبت. افتح نافذة الاختيار للمحاولة مرة أخرى.
O compartilhamento de áudio precisa de um navegador compatível e uma conexão segura.|Audio sharing requires a compatible browser and a secure connection.|共享音频需要兼容浏览器和安全连接。|ऑडियो शेयरिंग के लिए संगत ब्राउज़र और सुरक्षित कनेक्शन चाहिए।|Compartir audio requiere un navegador compatible y una conexión segura.|تتطلب مشاركة الصوت متصفحًا متوافقًا واتصالًا آمنًا.
O acesso ao microfone precisa de um navegador compatível e uma conexão segura.|Microphone access requires a compatible browser and a secure connection.|使用麦克风需要兼容浏览器和安全连接。|माइक्रोफ़ोन के लिए संगत ब्राउज़र और सुरक्षित कनेक्शन चाहिए।|El acceso al micrófono requiere un navegador compatible y una conexión segura.|يتطلب الوصول إلى الميكروفون متصفحًا متوافقًا واتصالًا آمنًا.
O compartilhamento foi encerrado antes de conectar.|Sharing ended before it could connect.|建立连接前共享已结束。|कनेक्शन होने से पहले शेयरिंग समाप्त हुई।|La compartición terminó antes de establecer la conexión.|انتهت المشاركة قبل اكتمال الاتصال.
Preset inválido: faltam nome ou código.|Invalid preset: missing name or code.|无效预设：缺少名称或代码。|अमान्य प्रीसेट: नाम या कोड नहीं है।|Preset no válido: falta el nombre o el código.|إعداد مسبق غير صالح، إذ ينقصه الاسم أو الشيفرة.
Código muito grande (limite: 1 MB por preset).|Code too large (limit: 1 MB per preset).|代码过大（每个预设限 1 MB）。|कोड बहुत बड़ा है (हर प्रीसेट की सीमा 1 MB है)।|El código es demasiado grande (límite: 1 MB por preset).|الشيفرة أكبر من الحد المسموح به البالغ 1 ميغابايت لكل إعداد مسبق.
Biblioteca inválida.|Invalid library.|无效预设库。|अमान्य लाइब्रेरी।|Biblioteca no válida.|المكتبة غير صالحة.
JSON sem uma lista presets.|JSON does not contain a preset list.|JSON 中没有预设列表。|JSON में प्रीसेट की सूची नहीं है।|El JSON no contiene una lista de presets.|لا يحتوي ملف JSON على قائمة بالإعدادات المسبقة.
Abrir em janela separada para manter o áudio ao recarregar|Open in a separate window to keep audio connected on reload|在单独窗口打开，刷新后保持音频连接|रीलोड करने पर भी ऑडियो चालू रखने के लिए अलग विंडो में खोलें|Abrir en otra ventana para mantener el audio al recargar|افتح في نافذة منفصلة للحفاظ على اتصال الصوت عند إعادة التحميل
Abrir seletor de áudio|Open audio picker|打开音频选择器|ऑडियो चयन संवाद खोलें|Abrir selector de audio|فتح نافذة اختيار الصوت
Prefiro um arquivo de música|Use a music file instead|使用音乐文件|संगीत फ़ाइल इस्तेमाल करें|Usar un archivo de música|أفضل استخدام ملف موسيقى

Sobre o putsputs|About putsputs|关于 putsputs|putsputs के बारे में|Acerca de putsputs|حول putsputs
Fechar sobre|Close About|关闭关于|परिचय बंद करें|Cerrar información|إغلاق المعلومات
Spotify|Spotify|Spotify|Spotify|Spotify|Spotify
Feedback|Feedback|反馈|प्रतिक्रिया|Comentarios|ملاحظات
Aceito|Accepted|已接受|स्वीकृत|Aceptado|مقبول
Recusado|Declined|已拒绝|अस्वीकृत|Rechazado|مرفوض
Desde|Since|起始日期|से|Desde|منذ
Visitas|Visits|访问次数|विज़िट|Visitas|الزيارات
Trocas de visual|Visual changes|切换次数|दृश्य परिवर्तन|Cambios de visual|تغييرات المشهد
Tempo de uso|Time in view|使用时长|उपयोग समय|Tiempo de uso|وقت الاستخدام
Tempo de escuta|Listening time|收听时长|सुनने का समय|Tiempo de escucha|وقت الاستماع
Mais visto|Most viewed|观看最久|सबसे अधिक देखा गया|Más visto|الأكثر مشاهدة
Tempo por visual|Time per visual|各视觉效果时长|हर दृश्य का समय|Tiempo por visual|الوقت لكل مشهد
Dados neste navegador|Data in this browser|本浏览器中的数据|इस ब्राउज़र का डेटा|Datos en este navegador|بيانات هذا المتصفح
VEJA SUA MÚSICA|SEE YOUR MUSIC|看见你的音乐|अपना संगीत देखें|MIRA TU MÚSICA|شاهد موسيقاك
Perguntas frequentes|Frequently asked questions|常见问题|अक्सर पूछे जाने वाले सवाल|Preguntas frecuentes|الأسئلة الشائعة
Pra começar|Getting started|入门|शुरू करने के लिए|Para empezar|البداية
O PutsPuts é de graça mesmo?|Is PutsPuts really free?|PutsPuts 真的免费吗？|क्या PutsPuts वाकई मुफ़्त है?|¿PutsPuts es gratis de verdad?|هل PutsPuts مجاني فعلًا؟
É, tudo aqui é grátis. O PutsPuts é meu hobby. Não tem assinatura, recurso pago nem microtransação.|Yes, everything here is free. PutsPuts is my hobby. There are no subscriptions, paid features or microtransactions.|是的，这里的一切都免费。PutsPuts 是我的业余爱好，没有订阅、付费功能或内购。|हाँ, यहाँ सब कुछ मुफ़्त है। PutsPuts मेरा शौक है। इसमें कोई सदस्यता, सशुल्क सुविधा या छोटी-मोटी इन-ऐप खरीदारी नहीं है।|Sí, aquí todo es gratis. PutsPuts es mi afición. No hay suscripciones, funciones de pago ni microtransacciones.|نعم، كل شيء هنا مجاني. PutsPuts هوايتي. لا توجد اشتراكات أو ميزات مدفوعة أو مشتريات صغيرة.
Como o PutsPuts funciona?|How does PutsPuts work?|PutsPuts 是怎么运作的？|PutsPuts कैसे काम करता है?|¿Cómo funciona PutsPuts?|كيف يعمل PutsPuts؟
O navegador analisa a música enquanto ela toca. Cada visual reage ao ritmo e à força dos graves, médios e agudos de um jeito. O bumbo pode fazer a imagem pulsar e os pratos podem acender pontinhos de luz.|Your browser analyzes the music as it plays. Each visual responds differently to the rhythm and the strength of the bass, mids and highs. A kick drum can make the image pulse, and cymbals can light up tiny dots.|浏览器会在音乐播放时分析音频。每种视觉效果都会以不同方式响应节奏以及低频、中频和高频的强度。底鼓能让画面跳动，镲声则能点亮细小的光点。|ब्राउज़र संगीत बजते समय उसका विश्लेषण करता है। हर दृश्य लय और बास, मध्य व ऊँची आवृत्तियों की तीव्रता पर अपने ढंग से प्रतिक्रिया देता है। बास ड्रम की थाप से दृश्य धड़क सकता है और झाँझ की आवाज़ से छोटे-छोटे बिंदु चमक सकते हैं।|El navegador analiza la música mientras suena. Cada visual reacciona a su manera al ritmo y a la intensidad de los graves, medios y agudos. El bombo puede hacer que la imagen pulse y los platillos pueden encender puntitos de luz.|يحلّل المتصفح الموسيقى أثناء تشغيلها. يتفاعل كل مشهد بطريقته مع الإيقاع وشدة الترددات المنخفضة والمتوسطة والعالية. قد تجعل ضربات الطبل الجهير الصورة تنبض، وقد تضيء الصنوج نقاطًا صغيرة.
Quer ver isso acontecendo? Experimente trocar o estilo na demonstração.|Want to see it in action? Try switching styles in the demo.|想看看实际效果？试试在演示中切换风格。|खुद देखना चाहते हैं? डेमो में शैली बदलकर देखें।|¿Quieres verlo en acción? Prueba a cambiar de estilo en la demostración.|تريد رؤية ذلك بنفسك؟ جرّب تبديل النمط في العرض التجريبي.
Tem app pra Android, iPhone ou TV?|Is there an app for Android, iPhone or TV?|有安卓、iPhone 或电视应用吗？|क्या Android, iPhone या टीवी के लिए ऐप है?|¿Hay una app para Android, iPhone o televisión?|هل يوجد تطبيق لأندرويد أو آيفون أو التلفزيون؟
Ainda não. A ideia é abrir o putsputs.com e dar o play sem instalar nada. No celular, dá pra deixar um ícone na tela inicial.|Not yet. Just open putsputs.com and hit play. On your phone, you can add an icon to the home screen.|暂时没有。打开 putsputs.com 就能播放，无需安装。在手机上，你可以将图标添加到主屏幕。|अभी नहीं। putsputs.com खोलकर सीधे चलाएँ। फ़ोन की होम स्क्रीन पर इसका आइकन जोड़ सकते हैं।|Todavía no. Solo tienes que abrir putsputs.com y darle a reproducir. En el móvil puedes añadir un icono a la pantalla de inicio.|ليس بعد. افتح putsputs.com واضغط على زر التشغيل مباشرة. على الهاتف، يمكنك إضافة أيقونة إلى الشاشة الرئيسية.
Instalar PutsPuts|Install PutsPuts|安装 PutsPuts|PutsPuts इंस्टॉल करें|Instalar PutsPuts|تثبيت PutsPuts
Android com Chrome|Android with Chrome|在安卓上使用 Chrome|Android पर Chrome|Android con Chrome|أندرويد مع Chrome
Abra o menu ⋮ e escolha “Instalar e criar atalho” → “Criar atalho” → “Adicionar”. Em algumas versões, procure “Adicionar à tela inicial”. Se aparecer “Instalar”, você também pode abrir o site como app.|Open the ⋮ menu and choose “Install or create shortcut” → “Create shortcut” → “Add.” In some versions, look for “Add to Home screen.” If you see “Install,” you can also open the site as an app.|打开 ⋮ 菜单，选择“安装或创建快捷方式”→“创建快捷方式”→“添加”。在某些版本中，请找“添加到主屏幕”。如果看到“安装”，也可以将网站作为应用打开。|⋮ मेन्यू खोलें और “इंस्टॉल करें या शॉर्टकट बनाएँ” → “शॉर्टकट बनाएँ” → “जोड़ें” चुनें। कुछ वर्शन में “होम स्क्रीन पर जोड़ें” देखें। अगर “इंस्टॉल करें” दिखे, तो साइट को ऐप की तरह भी खोल सकते हैं।|Abre el menú ⋮ y elige «Instalar o crear acceso directo» → «Crear acceso directo» → «Añadir». En algunas versiones, busca «Añadir a pantalla de inicio». Si aparece «Instalar», también puedes abrir el sitio como app.|افتح قائمة ⋮ واختر «التثبيت أو إنشاء اختصار» ← «إنشاء اختصار» ← «إضافة». في بعض الإصدارات، ابحث عن «إضافة إلى الشاشة الرئيسية». إذا ظهر خيار «تثبيت»، يمكنك أيضًا فتح الموقع كتطبيق.
iPhone com Safari|iPhone with Safari|在 iPhone 上使用 Safari|iPhone पर Safari|iPhone con Safari|آيفون مع Safari
Toque em “Compartilhar” → “Adicionar à Tela de Início”. Se aparecer “Abrir como App da Web”, ative essa opção. Toque em “Adicionar”.|Tap “Share” → “Add to Home Screen.” If you see “Open as Web App,” turn it on. Tap “Add.”|点按“分享”→“添加到主屏幕”。如果看到“作为网页 App 打开”，请开启此选项。点按“添加”。|“शेयर करें” → “होम स्क्रीन पर जोड़ें” पर टैप करें। “वेब ऐप के रूप में खोलें” दिखे तो उसे चालू करें। फिर “जोड़ें” पर टैप करें।|Toca «Compartir» → «Añadir a pantalla de inicio». Si aparece «Abrir como app web», activa esa opción. Toca «Añadir».|اضغط على «مشاركة» ← «إضافة إلى الشاشة الرئيسية». إذا ظهر خيار «فتح كتطبيق ويب»، ففعّله. ثم اضغط على «إضافة».
TV|TV|电视|टीवी|Televisión|التلفزيون
Experimente abrir o site no navegador da TV. Se o visual ficar pesado ou faltar som, conecte o computador à TV por HDMI e use a tela cheia.|Try opening the site in your TV’s browser. If the visual stutters or there’s no sound, connect your computer to the TV via HDMI and switch to fullscreen.|可以试试用电视浏览器打开网站。如果画面卡顿或没有声音，请用 HDMI 将电脑连接到电视，然后切换到全屏。|टीवी के ब्राउज़र में साइट खोलकर देखें। अगर दृश्य अटके या आवाज़ न आए, तो कंप्यूटर को HDMI से टीवी से जोड़ें और पूरी स्क्रीन में चलाएँ।|Prueba a abrir el sitio en el navegador del televisor. Si el visual va a saltos o no hay sonido, conecta el ordenador al televisor por HDMI y usa la pantalla completa.|جرّب فتح الموقع في متصفح التلفزيون. إذا تقطّع العرض أو غاب الصوت، فصِل الكمبيوتر بالتلفزيون عبر HDMI وشغّل العرض بملء الشاشة.
Sua música|Your music|你的音乐|आपका संगीत|Tu música|موسيقاك
Posso colocar a minha música?|Can I play my own music?|可以播放我自己的音乐吗？|क्या मैं अपना संगीत चला सकता हूँ?|¿Puedo poner mi propia música?|هل يمكنني تشغيل موسيقاي؟
Sim! Se quiser, eu te mostro como, passo a passo.|Yes! I can walk you through it step by step.|当然！我可以一步步教你。|हाँ! अगर चाहें तो मैं आपको एक-एक कदम दिखा सकता हूँ।|¡Sí! Si quieres, te enseño paso a paso.|نعم! يمكنني إرشادك خطوة بخطوة.
Me mostre como colocar minha música|Show me how to play my music|教我播放自己的音乐|मेरा संगीत चलाना सिखाएँ|Enséñame a poner mi música|أرني كيف أشغّل موسيقاي
Ou toque no nome da faixa, escolha “Meu som” e siga um destes caminhos.|Or tap the track name, choose “My audio,” and follow one of these options.|也可以点按曲名，选择“我的音频”，然后使用以下任一方式。|या गाने के नाम पर टैप करें, “मेरा ऑडियो” चुनें और इनमें से कोई तरीका अपनाएँ।|O toca el nombre de la pista, elige «Mi audio» y sigue una de estas opciones.|أو اضغط على اسم المقطع، واختر «صوتي»، واتبع إحدى هذه الطرق.
Som do computador|Computer audio|电脑音频|कंप्यूटर ऑडियो|Audio del ordenador|صوت الكمبيوتر
Escolha “Compartilhar áudio” e selecione a aba da música com o áudio ativado.|Choose “Share audio,” select the tab playing music, and make sure audio sharing is on.|选择“共享音频”，选中正在播放音乐的标签页，并确认已开启音频共享。|“ऑडियो साझा करें” चुनें, संगीत वाला टैब चुनें और ऑडियो शेयरिंग चालू रखें।|Elige «Compartir audio», selecciona la pestaña donde suena la música y activa el audio.|اختر «مشاركة الصوت»، وحدد علامة التبويب التي تشغّل الموسيقى، وتأكّد من تفعيل مشاركة الصوت.
Arquivos do aparelho|Files on your device|设备上的文件|डिवाइस की फ़ाइलें|Archivos del dispositivo|ملفات الجهاز
Em “Arquivo de áudio”, escolha “Um ou vários arquivos” ou “Pasta inteira”. No computador, também dá pra arrastar os arquivos pro visual.|Under “Audio file,” choose “One or more files” or “Entire folder.” On a computer, you can also drag files onto the visual.|在“音频文件”中选择“一个或多个文件”或“整个文件夹”。在电脑上，你也可以把文件拖到画面上。|“ऑडियो फ़ाइल” में “एक या कई फ़ाइलें” या “पूरा फ़ोल्डर” चुनें। कंप्यूटर पर फ़ाइलें खींचकर दृश्य पर भी छोड़ सकते हैं।|En «Archivo de audio», elige «Uno o varios archivos» o «Carpeta completa». En el ordenador también puedes arrastrar archivos al visual.|ضمن «ملف صوتي»، اختر «ملف واحد أو أكثر» أو «مجلد كامل». على الكمبيوتر، يمكنك أيضًا سحب الملفات وإفلاتها على المشهد.
Som do ambiente|Sound around you|周围的声音|आस-पास की आवाज़|Sonido ambiente|الصوت من حولك
Escolha “Microfone” e permita o acesso quando o navegador pedir.|Choose “Microphone” and allow access when your browser asks.|选择“麦克风”，然后在浏览器询问时允许访问。|“माइक्रोफ़ोन” चुनें और ब्राउज़र के पूछने पर अनुमति दें।|Elige «Micrófono» y permite el acceso cuando te lo pida el navegador.|اختر «الميكروفون» واسمح بالوصول عندما يطلب المتصفح ذلك.
O seletor aceita MP3, WAV, OGG/OGA, M4A, AAC, FLAC, Opus e WebM de áudio (.weba). Ao arrastar arquivos ou abrir uma pasta, o PutsPuts também reconhece AIF, AIFF e WMA. A reprodução depende do navegador e da codificação do arquivo. Se uma faixa não tocar, tente uma cópia em MP3.|The file picker accepts MP3, WAV, OGG/OGA, M4A, AAC, FLAC, Opus and WebM audio (.weba). PutsPuts also recognizes AIF, AIFF and WMA when you drag files in or open a folder. Playback depends on your browser and how the file was encoded. If a track won’t play, try an MP3 copy.|文件选择器支持 MP3、WAV、OGG/OGA、M4A、AAC、FLAC、Opus 和 WebM 音频（.weba）。拖入文件或打开文件夹时，PutsPuts 也能识别 AIF、AIFF 和 WMA。能否播放取决于浏览器和文件编码。如果某首曲目无法播放，请尝试使用 MP3 版本。|फ़ाइल चयनकर्ता MP3, WAV, OGG/OGA, M4A, AAC, FLAC, Opus और WebM ऑडियो (.weba) स्वीकार करता है। फ़ाइलें खींचकर छोड़ने या फ़ोल्डर खोलने पर PutsPuts AIF, AIFF और WMA भी पहचानता है। फ़ाइल चलेगी या नहीं, यह ब्राउज़र और फ़ाइल की एन्कोडिंग पर निर्भर है। अगर कोई गाना न चले, तो उसकी MP3 कॉपी आज़माएँ।|El selector acepta MP3, WAV, OGG/OGA, M4A, AAC, FLAC, Opus y audio WebM (.weba). Al arrastrar archivos o abrir una carpeta, PutsPuts también reconoce AIF, AIFF y WMA. La reproducción depende del navegador y de la codificación del archivo. Si una pista no suena, prueba con una copia en MP3.|يقبل منتقي الملفات صيغ MP3 وWAV وOGG/OGA وM4A وAAC وFLAC وOpus وصوت WebM بامتداد .weba. عند سحب الملفات أو فتح مجلد، يتعرّف PutsPuts أيضًا على AIF وAIFF وWMA. يعتمد التشغيل على المتصفح وترميز الملف. إذا تعذّر تشغيل مقطع، فجرّب نسخة بصيغة MP3.
Pra testar, toque no nome da faixa e escolha “Músicas de amostra” ou “Rádios”.|To try it out, tap the track name and choose “Sample tracks” or “Online radio.”|想试试效果？点按曲名，然后选择“示例音乐”或“电台”。|आज़माने के लिए गाने के नाम पर टैप करें और “उदाहरण संगीत” या “रेडियो” चुनें।|Para probarlo, toca el nombre de la pista y elige «Música de ejemplo» o «Radios».|للتجربة، اضغط على اسم المقطع واختر «موسيقى تجريبية» أو «إذاعات».
Dá pra usar Spotify ou YouTube?|Can I use Spotify or YouTube?|能用 Spotify 或 YouTube 吗？|क्या मैं Spotify या YouTube चला सकता हूँ?|¿Puedo usar Spotify o YouTube?|هل يمكنني استخدام Spotify أو YouTube؟
Sim! No computador, dê o play no Spotify ou no YouTube em outra aba. No PutsPuts, escolha “Meu som” → “Compartilhar áudio”. Selecione a aba da música e marque a opção de compartilhar o áudio.|Yes! On your computer, play Spotify or YouTube in another tab. In PutsPuts, choose “My audio” → “Share audio.” Select the tab playing music and enable audio sharing.|可以！在电脑的另一个标签页播放 Spotify 或 YouTube。在 PutsPuts 中选择“我的音频”→“共享音频”，选中播放音乐的标签页并开启音频共享。|हाँ! कंप्यूटर पर किसी दूसरे टैब में Spotify या YouTube चलाएँ। PutsPuts में “मेरा ऑडियो” → “ऑडियो साझा करें” चुनें। संगीत वाला टैब चुनें और ऑडियो शेयरिंग चालू करें।|¡Sí! En el ordenador, pon Spotify o YouTube en otra pestaña. En PutsPuts, elige «Mi audio» → «Compartir audio». Selecciona la pestaña donde suena la música y activa la opción de compartir audio.|نعم! على الكمبيوتر، شغّل Spotify أو YouTube في علامة تبويب أخرى. في PutsPuts، اختر «صوتي» ثم «مشاركة الصوت». حدّد علامة التبويب التي تشغّل الموسيقى وفعّل مشاركة الصوت.
Se estiver usando o app do Spotify, selecione a janela do app ou a tela inteira quando o navegador oferecer áudio nessa opção.|If you’re using the Spotify app, select its window or your entire screen if the browser offers audio sharing for that option.|如果你使用的是 Spotify 应用，可以在浏览器支持共享音频的情况下选择应用窗口或整个屏幕。|अगर Spotify ऐप इस्तेमाल कर रहे हैं, तो ब्राउज़र में ऑडियो शेयरिंग का विकल्प मिलने पर ऐप की विंडो या पूरी स्क्रीन चुनें।|Si usas la app de Spotify, selecciona su ventana o toda la pantalla si el navegador permite compartir el audio con esa opción.|إذا كنت تستخدم تطبيق Spotify، فاختر نافذته أو الشاشة كاملة إذا أتاح المتصفح مشاركة الصوت مع ذلك الخيار.
Confira se a música está tocando e se a aba está com som. Compartilhe de novo, escolhendo a aba da música e ativando o áudio no seletor. Se a opção não aparecer, tente pelo Chrome ou Edge no computador. No celular, experimente “Arquivo de áudio” ou “Microfone”.|Check that the music is playing and the tab isn’t muted. Share again, select the tab playing music, and enable audio in the browser picker. If the option is missing, try Chrome or Edge on a computer. On your phone, try “Audio file” or “Microphone.”|确认音乐正在播放且标签页未静音。重新共享，选择播放音乐的标签页，并在浏览器选择器中开启音频。如果找不到这个选项，请在电脑上试试 Chrome 或 Edge。在手机上，可以试试“音频文件”或“麦克风”。|देखें कि संगीत चल रहा है और टैब म्यूट नहीं है। फिर से शेयर करें, संगीत वाला टैब चुनें और चयनकर्ता में ऑडियो चालू करें। विकल्प न दिखे तो कंप्यूटर पर Chrome या Edge आज़माएँ। फ़ोन पर “ऑडियो फ़ाइल” या “माइक्रोफ़ोन” आज़माएँ।|Comprueba que la música esté sonando y que la pestaña no esté silenciada. Vuelve a compartir, elige la pestaña de la música y activa el audio en el selector. Si la opción no aparece, prueba con Chrome o Edge en el ordenador. En el móvil, prueba «Archivo de audio» o «Micrófono».|تأكّد من تشغيل الموسيقى ومن أن علامة التبويب ليست مكتومة. شارك مجددًا واختر علامة التبويب التي تشغّل الموسيقى وفعّل الصوت في المنتقي. إذا لم يظهر الخيار، جرّب Chrome أو Edge على الكمبيوتر. على الهاتف، جرّب «ملف صوتي» أو «الميكروفون».
O PutsPuts grava ou envia o que estou ouvindo?|Does PutsPuts record or send what I’m listening to?|PutsPuts 会录制或发送我正在听的内容吗？|क्या PutsPuts मेरे सुने जा रहे ऑडियो को रिकॉर्ड करता है या कहीं भेजता है?|¿PutsPuts graba o envía lo que escucho?|هل يسجّل PutsPuts ما أستمع إليه أو يرسله؟
Seu áudio fica no aparelho. O navegador analisa o som sem enviá-lo pro PutsPuts. O áudio só é gravado quando você escolhe gravar um vídeo pra baixar.|Your audio stays on your device. The browser analyzes it locally. Audio is recorded only when you choose to record a video to download.|音频会留在你的设备上。浏览器会在本地分析声音，不会将它发送给 PutsPuts。只有当你选择录制视频并下载时，才会录制音频。|आपका ऑडियो आपके डिवाइस पर रहता है। ब्राउज़र उसे PutsPuts को भेजे बिना उसका विश्लेषण करता है। ऑडियो तभी रिकॉर्ड होता है जब आप डाउनलोड करने के लिए वीडियो रिकॉर्ड करना चुनते हैं।|Tu audio se queda en el dispositivo. El navegador analiza el sonido sin enviarlo a PutsPuts. El audio solo se graba cuando eliges grabar un vídeo para descargarlo.|يبقى صوتك على جهازك. يحلّله المتصفح محليًا دون إرساله إلى PutsPuts. لا يُسجّل الصوت إلا عندما تختار تسجيل فيديو لتنزيله.
Se marcar “Guardar neste navegador” ao abrir uma música, uma cópia do arquivo fica salva nesse navegador.|If you turn on “Keep in this browser” when opening a track, a copy of the file is saved in that browser.|打开曲目时，如果勾选“保存在此浏览器中”，浏览器就会保存该文件的副本。|गाना खोलते समय “इस ब्राउज़र में रखें” चुनने पर फ़ाइल की एक कॉपी उसी ब्राउज़र में सहेजी जाती है।|Si marcas «Guardar en este navegador» al abrir una pista, se guarda una copia del archivo en ese navegador.|إذا فعّلت «احفظ في هذا المتصفح» عند فتح مقطع موسيقي، يحفظ المتصفح نسخة من الملف.
Do seu jeito|Make it yours|打造自己的效果|अपने तरीके से|A tu manera|على طريقتك
Consigo mexer nos shaders sem saber programar?|Can I tweak shaders without knowing how to code?|不会编程也能调整着色器吗？|क्या मैं कोडिंग जाने बिना शेडर बदल सकता हूँ?|¿Puedo ajustar los shaders sin saber programar?|هل يمكنني تعديل المظلّلات من دون معرفة البرمجة؟
Sim! Toque no botão de configurações até abrir “Configurações avançadas”. Experimente mudar as cores, o movimento ou a reação à música. Os controles variam de um visual pra outro. Use “Restaurar padrão” pra voltar ao original sem parar a música.|Yes! Tap the settings button until “Advanced settings” opens. Try changing the colors, movement or how the visual responds to music. The controls vary by visual. Use “Reset to default” to restore the original settings while the music keeps playing.|可以！点按设置按钮，直到打开“高级设置”。试着调整颜色、运动或对音乐的响应。每种视觉效果的控件各不相同。选择“恢复默认设置”即可还原，音乐会继续播放。|हाँ! सेटिंग्स बटन पर तब तक टैप करें जब तक “उन्नत सेटिंग्स” न खुल जाएँ। रंग, गति या संगीत पर दृश्य की प्रतिक्रिया बदलकर देखें। हर दृश्य के कंट्रोल अलग होते हैं। संगीत रोके बिना मूल सेटिंग्स पर लौटने के लिए “डिफ़ॉल्ट पर लौटें” चुनें।|¡Sí! Toca el botón de configuración hasta abrir «Ajustes avanzados». Prueba a cambiar los colores, el movimiento o la reacción a la música. Los controles cambian según el visual. Usa «Restablecer valores» para volver al original mientras sigue sonando la música.|نعم! اضغط على زر الإعدادات حتى تظهر «الإعدادات المتقدمة». جرّب تغيير الألوان أو الحركة أو الاستجابة للموسيقى. تختلف عناصر التحكم من مشهد لآخر. استخدم «استعادة الإعدادات الافتراضية» للعودة إلى الإعدادات الأصلية مع استمرار الموسيقى.
Gostei do resultado. Posso mandar esse visual pra alguém?|I like the result. Can I send this visual to someone?|我很喜欢这个效果，可以发给别人吗？|मुझे नतीजा पसंद आया। क्या मैं यह दृश्य किसी को भेज सकता हूँ?|Me gusta cómo quedó. ¿Puedo enviarle este visual a alguien?|أعجبني المشهد. هل يمكنني إرساله إلى أحد؟
Sim! Quando “Compartilhar visual” estiver disponível, use o botão pra enviar ou copiar o link com os ajustes do visual. A música fica com você. Quem abrir o link pode colocar o próprio som.|Yes! When “Share visual” is available, use it to send or copy a link with your visual settings. Your music stays with you. Anyone who opens the link can play their own audio.|可以！当“分享视觉效果”按钮可用时，点按即可发送或复制包含当前设置的链接。你的音乐会留在自己的设备上。打开链接的人可以播放自己的音频。|हाँ! “दृश्य साझा करें” उपलब्ध हो, तो उससे दृश्य की सेटिंग्स वाला लिंक भेजें या कॉपी करें। आपका संगीत आपके पास रहता है। लिंक खोलने वाला अपना ऑडियो चला सकता है।|¡Sí! Cuando esté disponible «Compartir visual», usa el botón para enviar o copiar un enlace con los ajustes del visual. Tu música se queda contigo. Quien abra el enlace puede poner su propio audio.|نعم! عندما يظهر زر «مشاركة المشهد»، استخدمه لإرسال رابط يتضمن إعدادات المشهد أو لنسخه. تبقى موسيقاك معك. ويمكن لمن يفتح الرابط تشغيل صوته الخاص.
Posso criar um estilo do zero?|Can I create a style from scratch?|可以从零开始创建一种风格吗？|क्या मैं शुरू से अपनी शैली बना सकता हूँ?|¿Puedo crear un estilo desde cero?|هل يمكنني إنشاء نمط من الصفر؟
Pode! No MilkDrop Lab, abra “Painéis” → “Exercícios”. Escolha um exercício, carregue o visual inicial e veja como cada mudança aparece na tela.|Yes! In MilkDrop Lab, open “Panels” → “Exercises”. Pick an exercise, load the starter visual, and see how each change appears on screen.|可以！在 MilkDrop Lab 中打开“面板”→“练习”。选择一项练习，加载初始效果，看看每次修改如何体现在屏幕上。|हाँ! MilkDrop Lab में “पैनल” → “अभ्यास” खोलें। कोई अभ्यास चुनें, शुरुआती दृश्य लोड करें और देखें कि हर बदलाव स्क्रीन पर कैसा दिखता है।|¡Claro! En MilkDrop Lab, abre «Paneles» → «Ejercicios». Elige un ejercicio, carga el visual inicial y mira cómo se refleja cada cambio en la pantalla.|نعم! في MilkDrop Lab، افتح «اللوحات» ثم «التمارين». اختر تمرينًا، وحمّل المشهد الأولي، وانظر كيف يظهر كل تغيير على الشاشة.
Criei um estilo. Posso publicar no PutsPuts?|I made a style. Can I publish it on PutsPuts?|我创建了一个风格，可以发布到 PutsPuts 吗？|मैंने एक शैली बनाई है। क्या उसे PutsPuts पर प्रकाशित कर सकता हूँ?|He creado un estilo. ¿Puedo publicarlo en PutsPuts?|أنشأت نمطًا. هل يمكنني نشره على PutsPuts؟
Pode mandar pelo Feedback! Prepare o código e os ajustes do seu visual, confira o conteúdo e envie pelo formulário. Se for viável, a gente publica na biblioteca do PutsPuts.|Send it through Feedback! Get your visual’s code and settings ready, review the contents, and submit them through the form. If possible, we’ll publish it in the PutsPuts library.|可以通过“反馈”发送！准备好视觉效果的代码和设置，检查内容后通过表单提交。如果可行，我们会把它发布到 PutsPuts 库中。|इसे “प्रतिक्रिया” से भेजें! अपने दृश्य का कोड और सेटिंग्स तैयार करें, सामग्री की जाँच करें और फ़ॉर्म से भेजें। अगर मुमकिन हुआ, तो हम इसे PutsPuts लाइब्रेरी में प्रकाशित करेंगे।|¡Envíalo desde «Comentarios»! Prepara el código y los ajustes del visual, revisa el contenido y envíalo por el formulario. Si es posible, lo publicaremos en la biblioteca de PutsPuts.|أرسله عبر «ملاحظات»! جهّز كود المشهد وإعداداته، وراجع المحتوى ثم أرسله عبر النموذج. سننشره في مكتبة PutsPuts إن أمكن.
Enviar visual pelo Feedback|Send a visual through Feedback|通过反馈发送视觉效果|प्रतिक्रिया के ज़रिए दृश्य भेजें|Enviar un visual desde Comentarios|إرسال مشهد عبر الملاحظات
Quero melhorar o PutsPuts. Posso contribuir?|I want to help improve PutsPuts. Can I contribute?|我想帮忙改进 PutsPuts，可以参与吗？|मैं PutsPuts को बेहतर बनाना चाहता हूँ। क्या मैं योगदान दे सकता हूँ?|Quiero mejorar PutsPuts. ¿Puedo contribuir?|أودّ تحسين PutsPuts. هل يمكنني المساهمة؟
Pode! O projeto ainda não é de código aberto. Talvez eu abra o código no futuro. Por enquanto, mande ideias, pedidos de recursos ou relatos de bugs pelo Feedback. Ajuda muito saber o que você tentou fazer e o que aconteceu.|Yes! I may open-source the project in the future. For now, send your ideas, feature requests or bug reports through Feedback. It helps to know what you tried and what happened.|当然可以！项目暂未开源，将来或许会开放源代码。目前，你可以通过“反馈”发送想法、功能建议或问题报告。告诉我你做了什么以及发生了什么，会很有帮助。|हाँ! यह प्रोजेक्ट अभी ओपन सोर्स नहीं है। हो सकता है आगे चलकर मैं इसका कोड खोल दूँ। फ़िलहाल अपने सुझाव, फ़ीचर अनुरोध या बग रिपोर्ट “प्रतिक्रिया” से भेजें। आपने क्या किया और क्या हुआ, यह बताने से बहुत मदद मिलती है।|¡Sí! El proyecto aún no es de código abierto. Quizá publique el código en el futuro. Mientras tanto, manda ideas, peticiones de funciones o avisos de errores desde «Comentarios». Ayuda mucho saber qué intentaste hacer y qué pasó.|نعم! المشروع ليس مفتوح المصدر حاليًا، وقد أتيح الكود في المستقبل. في الوقت الحالي، أرسل أفكارك أو اقتراحاتك أو بلاغات الأخطاء عبر «ملاحظات». من المفيد معرفة ما حاولت فعله وما حدث بعدها.
Gravações e festas|Recording and parties|录制与聚会|रिकॉर्डिंग और पार्टियाँ|Grabaciones y fiestas|التسجيل والحفلات
Posso gravar um vídeo com a minha música?|Can I record a video with my music?|可以录制带有自己音乐的视频吗？|क्या मैं अपने संगीत के साथ वीडियो रिकॉर्ड कर सकता हूँ?|¿Puedo grabar un vídeo con mi música?|هل يمكنني تسجيل فيديو مع موسيقاي؟
Sim! Coloque a música pra tocar, escolha um visual e toque em “Gravar visual com áudio”. Quando terminar, toque em “Parar e baixar”. O vídeo inclui o visual e o áudio, sem os menus. A disponibilidade da gravação e o formato dependem do navegador.|Yes! Start the music, pick a visual, and tap “Record visual with audio.” When you’re done, tap “Stop and download.” The video captures the visual and audio with the menus hidden. Recording availability and format depend on your browser.|可以！播放音乐，选择视觉效果，然后点按“录制视觉效果和音频”。完成后，点按“停止并下载”。视频包含视觉效果和音频，菜单不会出现在视频里。能否录制以及支持的格式取决于浏览器。|हाँ! संगीत चलाएँ, दृश्य चुनें और “दृश्य को ऑडियो के साथ रिकॉर्ड करें” पर टैप करें। काम हो जाए तो “रोकें और डाउनलोड करें” पर टैप करें। वीडियो में दृश्य और ऑडियो होंगे, मेन्यू नहीं। रिकॉर्डिंग और उसका फ़ॉर्मैट ब्राउज़र पर निर्भर करते हैं।|¡Sí! Pon música, elige un visual y toca «Grabar visual con audio». Cuando termines, toca «Detener y descargar». El vídeo incluye el visual y el audio, sin los menús. La disponibilidad de la grabación y el formato dependen del navegador.|نعم! شغّل الموسيقى واختر مشهدًا واضغط على «تسجيل المشهد مع الصوت». عند الانتهاء، اضغط على «إيقاف التسجيل والتنزيل». يتضمن الفيديو المشهد والصوت وتبقى القوائم مخفية. تعتمد إمكانية التسجيل وصيغته على المتصفح.
Posso usar o PutsPuts em baladas e eventos públicos?|Can I use PutsPuts at clubs and public events?|可以在夜店和公共活动中使用 PutsPuts 吗？|क्या मैं PutsPuts का इस्तेमाल क्लबों और सार्वजनिक कार्यक्रमों में कर सकता हूँ?|¿Puedo usar PutsPuts en discotecas y eventos públicos?|هل يمكنني استخدام PutsPuts في النوادي والفعاليات العامة؟
Pode! Ligue o computador à TV ou ao projetor e coloque o visual em tela cheia. Teste o som e a imagem antes de abrir a pista. Confira também as permissões das músicas e as licenças dos visuais de terceiros que escolher.|Yes! Connect your computer to a TV or projector and put the visual in fullscreen. Test the audio and video before the dance floor opens. Check the permissions for your music and the licenses for any third-party visuals you choose.|可以！将电脑连接到电视或投影仪，然后全屏播放视觉效果。在舞池开放前测试声音和画面，并确认所选音乐的使用权限和第三方视觉效果的许可证。|हाँ! कंप्यूटर को टीवी या प्रोजेक्टर से जोड़ें और दृश्य पूरी स्क्रीन में चलाएँ। डांस फ़्लोर खुलने से पहले आवाज़ और तस्वीर जाँच लें। चुने गए संगीत का इस्तेमाल करने की अनुमति और तीसरे पक्ष के दृश्यों के लाइसेंस भी जाँच लें।|¡Sí! Conecta el ordenador a un televisor o proyector y pon el visual a pantalla completa. Prueba el sonido y la imagen antes de abrir la pista. Revisa también los permisos de la música y las licencias de los visuales de terceros que elijas.|نعم! صِل الكمبيوتر بتلفزيون أو جهاز عرض وشغّل المشهد بملء الشاشة. اختبر الصوت والصورة قبل افتتاح ساحة الرقص. راجع أيضًا أذونات الموسيقى وتراخيص المشاهد التي تختارها من أعمال الآخرين.
Como deixo só o visual na tela?|How do I show just the visual?|怎样让屏幕只显示视觉效果？|स्क्रीन पर सिर्फ़ दृश्य कैसे दिखाऊँ?|¿Cómo dejo solo el visual en pantalla?|كيف أعرض المشهد وحده على الشاشة؟
Use “Tela cheia” ou pressione F no computador. Pra tirar os botões da frente, escolha “Esconder controles”. Pra trazer os controles de volta, toque no visual ou mova o mouse.|Use “Fullscreen” or press F on your computer. To clear the buttons from view, choose “Hide controls.” Tap the visual or move the mouse to bring them back.|在电脑上选择“全屏”或按 F。要隐藏按钮，请选择“隐藏控件”。点按画面或移动鼠标即可再次显示控件。|“पूरी स्क्रीन” चुनें या कंप्यूटर पर F दबाएँ। बटन हटाने के लिए “कंट्रोल छिपाएँ” चुनें। कंट्रोल वापस लाने के लिए दृश्य पर टैप करें या माउस हिलाएँ।|Usa «Pantalla completa» o pulsa F en el ordenador. Para quitar los botones, elige «Ocultar controles». Toca el visual o mueve el ratón para que vuelvan a aparecer.|اختر «ملء الشاشة» أو اضغط على F في الكمبيوتر. لإخفاء الأزرار، اختر «إخفاء عناصر التحكم». لإظهارها من جديد، اضغط على المشهد أو حرّك الفأرة.
O PutsPuts trava no meu celular ou PC. O que eu faço?|PutsPuts freezes on my phone or PC. What can I do?|PutsPuts 在我的手机或电脑上卡住了，怎么办？|मेरे फ़ोन या कंप्यूटर पर PutsPuts अटक जाता है। मैं क्या करूँ?|PutsPuts se queda bloqueado en mi móvil u ordenador. ¿Qué hago?|يتجمّد PutsPuts على هاتفي أو الكمبيوتر. ماذا أفعل؟
Em “Configurações avançadas” → “Filtros” → “Renderização”, escolha “Mais leve”. A imagem reinicia e a música continua. Se ainda travar, tente outro visual e feche abas ou jogos pesados.|Go to “Advanced settings” → “Filters” → “Rendering” and choose “Performance.” The visual restarts while the music keeps playing. If it still freezes, try a different visual and close demanding tabs or games.|打开“高级设置”→“滤镜”→“渲染”，然后选择“流畅”。画面会重新启动，音乐会继续播放。如果依然卡顿，请试试其他视觉效果，并关闭占用资源较多的标签页或游戏。|“उन्नत सेटिंग्स” → “फ़िल्टर” → “रेंडरिंग” में जाएँ और “बेहतर प्रदर्शन” चुनें। दृश्य फिर से शुरू होगा और संगीत चलता रहेगा। अगर फिर भी अटके, तो दूसरा दृश्य आज़माएँ और ज़्यादा संसाधन लेने वाले टैब या गेम बंद करें।|En «Ajustes avanzados» → «Filtros» → «Renderizado», elige «Rendimiento». El visual se reinicia y la música sigue sonando. Si aún se bloquea, prueba otro visual y cierra las pestañas o los juegos que consuman muchos recursos.|انتقل إلى «الإعدادات المتقدمة» ثم «الفلاتر» ثم «التصيير»، واختر «أداء أسرع». يُعاد تشغيل المشهد وتستمر الموسيقى. إذا استمر التجمّد، فجرّب مشهدًا آخر وأغلق علامات التبويب أو الألعاب التي تستهلك موارد كثيرة.
Se acontecer sempre, mande pelo Feedback o nome do visual, o modelo do aparelho e o navegador que você usou.|If it keeps happening, use Feedback to send the visual’s name, your device model and the browser you used.|如果反复出现，请通过“反馈”告诉我们视觉效果的名称、设备型号和所用浏览器。|अगर यह बार-बार हो, तो “प्रतिक्रिया” के ज़रिए दृश्य का नाम, डिवाइस का मॉडल और इस्तेमाल किया गया ब्राउज़र भेजें।|Si te pasa a menudo, envía desde «Comentarios» el nombre del visual, el modelo del dispositivo y el navegador que usaste.|إذا تكرّرت المشكلة، فأرسل اسم المشهد وطراز الجهاز والمتصفح الذي استخدمته عبر «ملاحظات».
Seus presets e preferências ficam neste dispositivo.|Your presets and preferences stay on this device.|你的预设和偏好设置保留在此设备上。|आपके प्रीसेट और प्राथमिकताएँ इसी डिवाइस पर रहती हैं।|Tus presets y preferencias se guardan en este dispositivo.|تبقى إعداداتك المسبقة وتفضيلاتك على هذا الجهاز.
Passo {step} de 3|Step {step} of 3|第 {step} 步，共 3 步|चरण {step} / 3|Paso {step} de 3|الخطوة {step} من 3
Sair do tutorial|Exit tutorial|退出教程|ट्यूटोरियल से बाहर निकलें|Salir del tutorial|الخروج من الشرح
Abra o seletor de áudio|Open the audio picker|打开音频选择器|ऑडियो चयनकर्ता खोलें|Abre el selector de audio|افتح منتقي الصوت
Clique no nome da faixa para ver as fontes de áudio.|Click the track name to see your audio sources.|点击曲名查看可用的音频来源。|ऑडियो स्रोत देखने के लिए गाने के नाम पर क्लिक करें।|Haz clic en el nombre de la pista para ver las fuentes de audio.|انقر على اسم المقطع لعرض مصادر الصوت.
Abra Meu som|Open “My audio”|打开“我的音频”|“मेरा ऑडियो” खोलें|Abre Mi audio|افتح «صوتي»
Selecione Meu som na lista de fontes de áudio.|Select “My audio” in the list of audio sources.|在音频来源列表中选择“我的音频”。|ऑडियो स्रोतों की सूची में “मेरा ऑडियो” चुनें।|Selecciona «Mi audio» en la lista de fuentes de audio.|اختر «صوتي» من قائمة مصادر الصوت.
Escolha como usar seu áudio|Choose how to play your audio|选择使用音频的方式|चुनें कि अपना ऑडियो कैसे चलाएँ|Elige cómo usar tu audio|اختر كيفية استخدام صوتك
No seletor do navegador, escolha a aba em que a música está tocando e deixe a opção de compartilhar áudio ligada.|In the browser picker, choose the tab playing music and leave audio sharing turned on.|在浏览器选择器中选中播放音乐的标签页，并保持音频共享开启。|ब्राउज़र के चयनकर्ता में संगीत वाला टैब चुनें और ऑडियो शेयरिंग चालू रखें।|En el selector del navegador, elige la pestaña donde suena la música y deja activada la opción de compartir audio.|في منتقي المتصفح، اختر علامة التبويب التي تشغّل الموسيقى وأبقِ مشاركة الصوت مفعّلة.
Abra músicas do seu dispositivo. Você pode escolher um ou vários arquivos, ou uma pasta inteira.|Open music from your device. You can choose one or more files, or an entire folder.|打开设备上的音乐。可以选择一个或多个文件，也可以选择整个文件夹。|अपने डिवाइस से संगीत खोलें। आप एक या कई फ़ाइलें या पूरा फ़ोल्डर चुन सकते हैं।|Abre música de tu dispositivo. Puedes elegir uno o varios archivos, o una carpeta completa.|افتح الموسيقى الموجودة على جهازك. يمكنك اختيار ملف واحد أو أكثر، أو مجلد كامل.
Permita o acesso ao microfone para visualizar o som ao seu redor.|Allow microphone access to visualize the sound around you.|允许访问麦克风，将周围的声音变成画面。|आस-पास की आवाज़ को दृश्य में बदलने के लिए माइक्रोफ़ोन की अनुमति दें।|Permite el acceso al micrófono para visualizar el sonido que te rodea.|اسمح بالوصول إلى الميكروفون لتحويل الصوت من حولك إلى مشهد.
Escolha seus arquivos|Choose your files|选择你的文件|अपनी फ़ाइलें चुनें|Elige tus archivos|اختر ملفاتك
Use Um ou vários arquivos ou Pasta inteira para abrir suas músicas.|Use “One or more files” or “Entire folder” to open your music.|使用“一个或多个文件”或“整个文件夹”打开音乐。|अपना संगीत खोलने के लिए “एक या कई फ़ाइलें” या “पूरा फ़ोल्डर” चुनें।|Usa «Uno o varios archivos» o «Carpeta completa» para abrir tu música.|استخدم «ملف واحد أو أكثر» أو «مجلد كامل» لفتح موسيقاك.
Enviar shader|Submit shader|提交着色器|शेडर भेजें|Enviar shader|إرسال المظلّل
Escolha o visual atual ou um arquivo seu. Confira o código e os ajustes antes de abrir o formulário.|Choose the current visual or your own file. Review the code and settings before opening the form.|选择当前视觉效果或你自己的文件。打开表单前，请检查代码和设置。|मौजूदा विज़ुअल या अपनी कोई फ़ाइल चुनें। फ़ॉर्म खोलने से पहले कोड और सेटिंग जाँच लें।|Elige el visual actual o un archivo tuyo. Revisa el código y los ajustes antes de abrir el formulario.|اختر المؤثر الحالي أو ملفًا من جهازك. راجع الكود والإعدادات قبل فتح النموذج.
Usar visual atual|Use current visual|使用当前视觉效果|मौजूदा विज़ुअल इस्तेमाल करें|Usar el visual actual|استخدام المؤثر الحالي
Escolher arquivo|Choose file|选择文件|फ़ाइल चुनें|Elegir archivo|اختيار ملف
O código ainda não está disponível. Aguarde o visual carregar ou escolha um arquivo.|The code isn’t available yet. Wait for the visual to load or choose a file.|代码尚未就绪。请等待视觉效果加载完毕，或选择文件。|कोड अभी उपलब्ध नहीं है। विज़ुअल लोड होने तक रुकें या कोई फ़ाइल चुनें।|El código aún no está disponible. Espera a que se cargue el visual o elige un archivo.|الكود غير متاح بعد. انتظر حتى يكتمل تحميل المؤثر أو اختر ملفًا.
O código ainda não foi aplicado. O pacote inclui somente o código.|The code hasn’t been applied yet. The package contains only the code.|代码尚未应用。提交包只包含代码。|कोड अभी लागू नहीं किया गया है। पैकेज में सिर्फ़ कोड है।|Todavía no se ha aplicado el código. El paquete solo incluye el código.|لم يُطبّق الكود بعد. تتضمن الحزمة الكود فقط.
Preset da biblioteca|Library preset|库中的预设|लाइब्रेरी का प्रीसेट|Preset de la biblioteca|إعداد مسبق من المكتبة
Selecione um preset.|Select a preset.|请选择预设。|कोई प्रीसेट चुनें।|Selecciona un preset.|اختر إعدادًا مسبقًا.
Pacote para feedback|Feedback package|反馈提交包|प्रतिक्रिया के लिए पैकेज|Paquete para el formulario de comentarios|حزمة الملاحظات
Cole o pacote no feedback. Se ele for grande, compartilhe um link para o arquivo.|Paste the package into the feedback form. If it’s large, share a link to the file.|将提交包粘贴到反馈表单中。如果内容太大，请分享文件链接。|पैकेज को प्रतिक्रिया फ़ॉर्म में पेस्ट करें। अगर वह बड़ा है, तो फ़ाइल का लिंक साझा करें।|Pega el paquete en el formulario de comentarios. Si es grande, comparte un enlace al archivo.|ألصق الحزمة في نموذج الملاحظات. إذا كانت كبيرة، فشارك رابطًا للملف.
Copiar pacote|Copy package|复制提交包|पैकेज कॉपी करें|Copiar paquete|نسخ الحزمة
Baixar pacote|Download package|下载提交包|पैकेज डाउनलोड करें|Descargar paquete|تنزيل الحزمة
Abrir formulário de feedback|Open feedback form|打开反馈表单|प्रतिक्रिया फ़ॉर्म खोलें|Abrir formulario de comentarios|فتح نموذج الملاحظات
Pacote copiado. Cole no formulário de feedback.|Package copied. Paste it into the feedback form.|已复制提交包。请将它粘贴到反馈表单中。|पैकेज कॉपी हो गया। इसे प्रतिक्रिया फ़ॉर्म में पेस्ट करें।|Paquete copiado. Pégalo en el formulario de comentarios.|نُسخت الحزمة. ألصقها في نموذج الملاحظات.
Copie o pacote selecionado manualmente.|Copy the selected package manually.|请手动复制选中的提交包。|चुने गए पैकेज को मैन्युअल रूप से कॉपी करें।|Copia manualmente el paquete seleccionado.|انسخ الحزمة المحددة يدويًا.
O arquivo ultrapassa o limite de 5 MB.|The file exceeds the 5 MB limit.|文件大小超过 5 MB 的限制。|फ़ाइल 5 MB की सीमा से बड़ी है।|El archivo supera el límite de 5 MB.|يتجاوز حجم الملف الحد الأقصى البالغ 5 ميغابايت.
Este arquivo não contém um preset compatível.|This file doesn’t contain a compatible preset.|此文件不包含兼容的预设。|इस फ़ाइल में कोई संगत प्रीसेट नहीं है।|Este archivo no contiene un preset compatible.|لا يحتوي هذا الملف على إعداد مسبق متوافق.
Não foi possível ler o arquivo.|Couldn’t read the file.|无法读取文件。|फ़ाइल पढ़ी नहीं जा सकी।|No se pudo leer el archivo.|تعذّرت قراءة الملف.
O formulário de feedback está indisponível.|The feedback form is unavailable.|反馈表单暂不可用。|प्रतिक्रिया फ़ॉर्म उपलब्ध नहीं है।|El formulario de comentarios no está disponible.|نموذج الملاحظات غير متاح.
No MilkDrop Lab, use Exportar → Butterchurn JSON.|In MilkDrop Lab, choose “Export” → “Butterchurn JSON.”|在 MilkDrop Lab 中，选择“导出”→“Butterchurn JSON”。|MilkDrop Lab में “एक्सपोर्ट करें” → “Butterchurn JSON” चुनें।|En MilkDrop Lab, elige «Exportar» → «Butterchurn JSON».|في MilkDrop Lab، اختر «تصدير» ثم «Butterchurn JSON».
Ver código-fonte|View source code|查看源代码|सोर्स कोड देखें|Ver código fuente|عرض الكود المصدري
Cookies e Estatísticas|Cookies and statistics|Cookie 和统计|कुकी और आँकड़े|Cookies y estadísticas|ملفات تعريف الارتباط والإحصاءات
O PutsPuts transforma sua música em imagens que acompanham o ritmo, as frequências e a intensidade do som.|PutsPuts turns your music into images that follow the rhythm, frequencies and intensity of the sound.|PutsPuts 将音乐变成随节奏、频率和音量变化的画面。|PutsPuts संगीत को लय, आवृत्ति और तीव्रता के साथ बदलते दृश्यों में बदलता है।|PutsPuts convierte tu música en imágenes que siguen el ritmo, las frecuencias y la intensidad del sonido.|يحوّل PutsPuts موسيقاك إلى صور تتبع إيقاع الصوت وتردداته وشدته.
PutsPuts vem do “puts, puts” que a gente faz pra imitar o grave batendo forte no subwoofer. Duas sílabas e já dá pra imaginar a pista de dança.|PutsPuts is how we mimic the thump of a subwoofer in Brazil. Two beats and you can picture the dance floor.|在巴西，人们用“puts, puts”模仿低音炮的重低音。只要两拍，舞池就浮现在眼前。|ब्राज़ील में हम सबवूफ़र की धमक की नकल करते हुए “puts, puts” बोलते हैं। दो धड़कनों में डांस फ़्लोर याद आ जाता है।|PutsPuts viene del «puts, puts» con el que imitamos los graves del subwoofer en Brasil. Dos golpes y ya te imaginas la pista de baile.|في البرازيل نقلّد دقات مكبر الصوت الجهير بقول «بوتس بوتس». دقتان وتخطر ساحة الرقص ببالك.
Como o PutsPuts nasceu|How PutsPuts started|PutsPuts 的由来|PutsPuts की शुरुआत|Cómo nació PutsPuts|كيف بدأ PutsPuts
Fiz o PutsPuts porque adoro ver música. É uma homenagem ao meu pai, que me apresentou à programação, e a quem cria visuais pra gente curtir o som. Meu pai inventava exercícios em Visual Basic 6 pra me cativar. As linhas e os loops daqueles exercícios me vêm à cabeça quando vejo o Zen String Spiral.|I made PutsPuts because I love watching music. It's a tribute to my dad, who introduced me to programming, and to everyone who makes visuals for us to enjoy with our music. Dad made up Visual Basic 6 exercises to get me hooked. Zen String Spiral takes me back to those lines and loops.|我做 PutsPuts 是因为我喜欢看见音乐。它献给带我走进编程世界的父亲，也献给每一位为音乐创作画面的人。为了勾起我的兴趣，父亲会用 Visual Basic 6 给我设计练习。看到 Zen String Spiral，我就想起那些线条和循环。|मैंने PutsPuts बनाया क्योंकि मुझे संगीत को देखना बहुत पसंद है। यह मेरे पिता को समर्पित है, जिन्होंने मुझे प्रोग्रामिंग से परिचित कराया, और उन सभी को जो संगीत के साथ देखने के लिए दृश्य बनाते हैं। मेरी दिलचस्पी जगाने के लिए पापा Visual Basic 6 के अभ्यास बनाया करते थे। Zen String Spiral मुझे उन्हीं रेखाओं और लूप की याद दिलाता है।|Hice PutsPuts porque me encanta ver la música. Es un homenaje a mi padre, que me enseñó a programar, y a quienes crean visuales para que disfrutemos del sonido. Mi padre inventaba ejercicios en Visual Basic 6 para despertar mi curiosidad. Zen String Spiral me recuerda las líneas y los bucles de aquellos ejercicios.|صنعت PutsPuts لأنني أحب مشاهدة الموسيقى. إنه تحية لأبي الذي عرّفني على البرمجة، ولكل من يصنع مشاهد نستمتع بها مع الموسيقى. كان أبي يبتكر تمارين بلغة Visual Basic 6 ليشدّ انتباهي. وعندما أرى Zen String Spiral أتذكر خطوط تلك التمارين وحلقاتها.
Zen String Spiral, primeira variação|Zen String Spiral, first variation|Zen String Spiral，第一个变体|Zen String Spiral, पहला रूप|Zen String Spiral, primera variación|Zen String Spiral، النسخة الأولى
Zen String Spiral, segunda variação|Zen String Spiral, second variation|Zen String Spiral，第二个变体|Zen String Spiral, दूसरा रूप|Zen String Spiral, segunda variación|Zen String Spiral، النسخة الثانية
Até dezembro de 2026, foram umas 200 horas, mais de 850 prompts e 193 commits. A IA escreveu o código. A direção técnica, a curadoria, a interface e a criação de vários shaders são minhas. Os bugs que deixei passar também.|By December 2026, I'd put in about 200 hours, more than 850 prompts and 193 commits. AI wrote the code. The technical direction, curation, interface and several shaders are mine. So are the bugs I missed.|截至 2026 年 12 月，我投入了约 200 小时，写了 850 多条提示词，并做了 193 次代码提交。代码由 AI 编写。技术方向、内容策划、界面和多款着色器由我创作。漏掉的 bug 也算我的。|दिसंबर 2026 तक मैंने करीब 200 घंटे लगाए, 850 से ज़्यादा प्रॉम्प्ट लिखे और 193 कमिट किए। कोड AI ने लिखा। तकनीकी दिशा, दृश्यों का चयन, इंटरफ़ेस और कई शेडर मेरे हैं। जो बग छूट गए, वे भी मेरे ही हैं।|Hasta diciembre de 2026, le dediqué unas 200 horas, más de 850 prompts y 193 commits. La IA escribió el código. La dirección técnica, la selección de visuales, la interfaz y varios shaders son míos. Los errores que se me escaparon también.|حتى ديسمبر 2026، أمضيت نحو 200 ساعة، وكتبت أكثر من 850 طلبًا، وسجّلت 193 تعديلًا في Git. كتب الذكاء الاصطناعي الشفرة. أما التوجيه التقني واختيار المشاهد والواجهة وعدة مظلّلات فمن عملي. والأخطاء التي فاتتني أيضًا.
Alguns visuais vêm do acervo MilkDrop do projectM. Outros têm inspirações como os displays VFD dos vídeos do Posy. Fui refinando o projeto com o feedback de grupos na internet e de pessoas que conheço. Obrigado por cada dica, comentário e sugestão!|Some visuals come from projectM's MilkDrop collection. Others take inspiration from things like the VFD displays in Posy's videos. I refined the project with feedback from online groups and people I know. Thank you for every tip, comment and suggestion!|有些画面来自 projectM 的 MilkDrop 预设库，另一些则受到 Posy 视频里的 VFD 显示屏等事物启发。我参考了网上社群和身边朋友的反馈，不断改进这个项目。感谢每一条提示、评论和建议！|कुछ दृश्य projectM के MilkDrop संग्रह से हैं। कुछ की प्रेरणा Posy के वीडियो में दिखने वाले VFD डिस्प्ले जैसी चीज़ें हैं। इंटरनेट के समूहों और अपने परिचितों की राय से मैंने प्रोजेक्ट को सँवारा। हर टिप, टिप्पणी और सुझाव के लिए शुक्रिया!|Algunos visuales vienen de la colección MilkDrop de projectM. Otros se inspiran en cosas como las pantallas VFD de los vídeos de Posy. Fui afinando el proyecto con los comentarios de grupos en internet y gente que conozco. ¡Gracias por cada consejo, comentario y sugerencia!|بعض المشاهد من مجموعة MilkDrop التابعة لـ projectM. وبعضها مستوحى من أشياء مثل شاشات VFD في مقاطع Posy. صقلت المشروع مستعينًا بآراء مجموعات على الإنترنت وأشخاص أعرفهم. شكرًا على كل نصيحة وتعليق واقتراح!
Deixa rodando na TV da sala, anima uma festa, cria um clima pra conversar com música de fundo ou frita olhando pra tela, igual a gente fazia no Windows Media Player.|Leave it running on the living room TV, liven up a party, set the mood for a chat with music in the background, or zone out in front of the screen like we used to with Windows Media Player.|可以在客厅电视上当背景、给派对添点热闹、配上背景音乐和朋友聊天，也可以盯着屏幕发呆，就像当年用 Windows Media Player 一样。|इसे बैठक के टीवी पर चलने दो, पार्टी में रंग भरो, हल्के बैकग्राउंड संगीत के साथ बातचीत का माहौल बनाओ, या स्क्रीन में खो जाओ, जैसे हम Windows Media Player के दिनों में करते थे।|Déjalo de fondo en la tele, anima una fiesta, pon música suave para charlar o quédate hipnotizado mirando la pantalla, como hacíamos con Windows Media Player.|شغّله على تلفزيون غرفة الجلوس، أو أضف حيوية إلى حفلة، أو هيّئ جوًا للدردشة مع موسيقى في الخلفية، أو انغمس في مشاهدة الشاشة كما كنا نفعل مع Windows Media Player.
O PutsPuts é grátis. Põe um som que você ama e se diverte.|PutsPuts is free. Put on something you love and have fun.|PutsPuts 免费使用。放一首你喜欢的歌，尽情享受吧。|PutsPuts मुफ़्त है। अपनी पसंद का संगीत लगाइए और मज़े कीजिए।|PutsPuts es gratis. Pon algo que te guste y pásalo bien.|PutsPuts مجاني. شغّل موسيقى تحبها واستمتع.
Este navegador guarda seu histórico, favoritos, ajustes e estatísticas até você limpar os dados do site. O cookie do tutorial dura um ano.|This browser keeps your history, favorites, settings and statistics until you clear site data. The tutorial cookie lasts one year.|历史记录、收藏、设置和统计信息会保留到清除网站数据为止。教程 Cookie 有效期一年。|इतिहास, पसंद, सेटिंग और आँकड़े साइट का डेटा मिटाने तक यहीं रहते हैं। ट्यूटोरियल कुकी एक साल रहती है।|El historial, los favoritos, los ajustes y las estadísticas se guardan hasta borrar los datos del sitio. La cookie del tutorial dura un año.|يحفظ المتصفح السجل والمفضلة والإعدادات والإحصاءات حتى مسح بيانات الموقع. يبقى ملف تعريف الارتباط للشرح سنة واحدة.
Com seu aceite, o Google Analytics usa cookies de medição. Ao recusar, você interrompe os envios e remove esses cookies. Os dados locais continuam no dispositivo.|With your consent, Google Analytics uses measurement cookies. Declining stops reporting and removes those cookies. Local data stays on this device.|同意后，Google Analytics 会使用衡量 Cookie。拒绝将停止发送并移除这些 Cookie。本地数据仍保留在设备上。|सहमति पर Google Analytics मापन कुकी इस्तेमाल करता है। इनकार करने पर रिपोर्ट भेजना रुक जाता है और ये कुकी हट जाती हैं। स्थानीय डेटा यहीं रहता है।|Con tu permiso, Google Analytics usa cookies de medición. Rechazar detiene los envíos y borra esas cookies. Los datos locales permanecen en el dispositivo.|بموافقتك يستخدم Google Analytics ملفات تعريف ارتباط للقياس. يوقف الرفض الإرسال ويحذف تلك الملفات. تبقى البيانات المحلية على الجهاز.
VEJA O SOM|SEE THE SOUND|看见声音|ध्वनि देखें|MIRA EL SONIDO|شاهد الصوت
Sobre|About|关于|परिचय|Acerca de|حول
Atalhos|Shortcuts|快捷键|शॉर्टकट|Atajos|الاختصارات
Créditos|Credits|鸣谢|श्रेय|Créditos|الاعتمادات
Informações|Information|信息|जानकारी|Información|معلومات
Compartilhei a tela. Cadê o som?|Why is the shared audio silent?|为什么共享后没有声音？|साझा करने पर आवाज़ क्यों नहीं आ रही?|¿Por qué no llega el audio compartido?|لماذا لا يصل الصوت عند المشاركة؟
Como os visuais reagem à música?|How do visuals react to music?|视觉效果如何响应音乐？|दृश्य संगीत पर कैसे प्रतिक्रिया देते हैं?|¿Cómo reaccionan los visuales a la música?|كيف تتفاعل العروض مع الموسيقى؟
O PutsPuts analisa o som em tempo real. Cada visual usa sinais como graves, volume e ritmo do seu jeito, então vale experimentar a mesma faixa com visuais diferentes.|PutsPuts analyzes sound in real time. Each visual uses signals such as bass, volume, and rhythm in its own way, so try the same track with different visuals.|PutsPuts 实时分析声音。每种视觉效果以不同方式利用低音、音量和节奏等信号，可以用同一首歌尝试不同效果。|PutsPuts रियल टाइम में ध्वनि का विश्लेषण करता है। हर दृश्य बास, वॉल्यूम और लय का अलग तरह से इस्तेमाल करता है। एक ही गीत पर अलग दृश्य आज़माएँ।|PutsPuts analiza el sonido en tiempo real. Cada visual usa señales como los graves, el volumen y el ritmo a su manera. Prueba la misma pista con distintos visuales.|يحلّل PutsPuts الصوت لحظيًا. يستخدم كل عرض إشارات مثل الجهير ومستوى الصوت والإيقاع بطريقته. جرّب المقطع نفسه مع عروض مختلفة.
Seu som, seu visual.|Your sound, your visual.|你的声音，你的视觉。|आपकी ध्वनि, आपका दृश्य।|Tu sonido, tu visual.|صوتك، وعرضك البصري.
Para capturar o computador, use HTTPS e marque “Compartilhar áudio” no seletor do navegador. A disponibilidade depende do navegador e do sistema.|To capture computer audio, use HTTPS and enable “Share audio” in the browser picker. Availability depends on your browser and system.|要捕获电脑音频，请使用 HTTPS，并在浏览器选择器中勾选“分享音频”。可用性取决于浏览器和系统。|कंप्यूटर ऑडियो के लिए HTTPS इस्तेमाल करें और ब्राउज़र के चयन में “ऑडियो साझा करें” चालू करें। उपलब्धता ब्राउज़र और सिस्टम पर निर्भर है।|Para capturar el audio del ordenador, usa HTTPS y activa “Compartir audio” en el selector. La disponibilidad depende del navegador y del sistema.|لالتقاط صوت الكمبيوتر، استخدم HTTPS وفعّل «مشاركة الصوت» في منتقي المتصفح. يعتمد التوفر على المتصفح والنظام.
Atalhos de teclado|Keyboard shortcuts|键盘快捷键|कीबोर्ड शॉर्टकट|Atajos de teclado|اختصارات لوحة المفاتيح
Atalhos de teclado. Clique para não mostrar novamente.|Keyboard shortcuts. Click to hide this tip permanently.|键盘快捷键。点击后不再显示。|कीबोर्ड शॉर्टकट। यह सुझाव फिर न दिखाने के लिए क्लिक करें।|Atajos de teclado. Haz clic para dejar de mostrar esta ayuda.|اختصارات لوحة المفاتيح. انقر كي لا يظهر هذا التلميح مجددًا.
Trocar variante|Change variant|切换变体|वेरिएंट बदलें|Cambiar variante|تبديل النمط
Diminuir ou aumentar a velocidade|Slow down or speed up the visual|降低或提高画面速度|दृश्य की गति घटाएँ या बढ़ाएँ|Reducir o aumentar la velocidad visual|إبطاء الحركة أو تسريعها
Modo noturno|Night mode|夜间模式|नाइट मोड|Modo nocturno|الوضع الليلي
Limpar traços nos visuais de desenho|Clear strokes in drawing visuals|清除绘画类画面中的笔迹|चित्र वाले दृश्यों की रेखाएँ मिटाएँ|Borrar trazos en los visuales de dibujo|مسح الخطوط في مشاهد الرسم
Virar a folha|Turn the page|翻页|पन्ना पलटें|Pasar la página|اقلب الصفحة
Traços apagados|Strokes cleared|笔迹已清除|रेखाएँ मिट गईं|Trazos borrados|تم مسح الخطوط
Favoritar ou desfavoritar o visual|Add or remove a favorite visual|收藏或取消收藏当前画面|दृश्य को पसंदीदा में जोड़ें या हटाएँ|Añadir o quitar el visual de favoritos|إضافة المشهد إلى المفضلة أو إزالته
Fixar ou soltar os controles|Pin or unpin controls|固定或取消固定控件|कंट्रोल पिन या अनपिन करें|Fijar o soltar los controles|تثبيت عناصر التحكم أو إلغاء تثبيتها
Trocar visual|Change visual|切换视觉效果|दृश्य बदलें|Cambiar visual|تغيير العرض
Pausar ou retomar a música e a animação|Pause or resume music and animation|暂停或继续音乐和动画|संगीत और ऐनिमेशन रोकें या जारी रखें|Pausar o reanudar la música y la animación|إيقاف الموسيقى والحركة مؤقتًا أو استئنافهما
Pausar ou retomar a troca automática|Pause or resume visual cycling|暂停或继续自动切换|दृश्य बदलना रोकें या जारी रखें|Pausar o reanudar el cambio de visuales|إيقاف تبديل العروض مؤقتًا أو استئنافه
Fechar painéis ou sair da tela cheia|Close panels or exit fullscreen|关闭面板或退出全屏|पैनल बंद करें या पूरी स्क्रीन से बाहर आएँ|Cerrar paneles o salir de pantalla completa|إغلاق اللوحات أو مغادرة ملء الشاشة
Aplicar código no editor|Apply code in the editor|应用编辑器代码|संपादक में कोड लागू करें|Aplicar código en el editor|تطبيق الكود في المحرر
Nos visuais 3D, arraste para mover a câmera.|Drag to move the camera in 3D visuals.|在 3D 视觉效果中拖动可移动相机。|3D दृश्यों में कैमरा घुमाने के लिए खींचें।|Arrastra para mover la cámara en los visuales 3D.|اسحب لتحريك الكاميرا في العروض ثلاثية الأبعاد.
Músicas de exemplo e do tutorial|Sample and tutorial music|示例和教程音乐|उदाहरण और ट्यूटोरियल का संगीत|Música de ejemplo y del tutorial|موسيقى الأمثلة والشرح
Faixas de Kevin MacLeod (|Tracks by Kevin MacLeod (|Kevin MacLeod 的音乐（|Kevin MacLeod के गीत (|Canciones de Kevin MacLeod (|مقاطع من Kevin MacLeod (
), sob|), under|），采用|), लाइसेंस|), bajo|)، بترخيص
. MP3 originais, sem alterações.|. Original, unmodified MP3s.|。原始 MP3，未经修改。|. मूल MP3, बिना बदलाव।|. MP3 originales, sin cambios.|. ملفات MP3 أصلية دون تعديل.
Feito com|Made with|制作工具|इनसे बनाया गया|Hecho con|صُنع باستخدام
 e| and| 和| और| y| و
. Inspirado no AVS do Winamp.|. Inspired by Winamp AVS.|。灵感来自 Winamp AVS。|. Winamp AVS से प्रेरित।|. Inspirado en AVS de Winamp.|. مستوحى من AVS في Winamp.

Uma música, infinitos visuais.|One track, endless visuals.|一首音乐，无限视觉。|एक गीत, अनगिनत दृश्य।|Una canción, infinitos visuales.|مقطع واحد، عروض بصرية بلا حدود.
Espaço|Space|空格|स्पेस|Espacio|مسافة


Modelo físico|Physical model|物理模型|भौतिक मॉडल|Modelo físico|النموذج الفيزيائي
Personalizado|Custom|自定义|कस्टम|Personalizado|مخصص
Estático|Static|静态|स्थिर|Estático|ثابت
Em rotação|Rotating|旋转中|घूर्णनशील|En rotación|في دوران
Com carga|With charge|带电|आवेश सहित|Con carga|مع شحنة
Rotação e carga|Rotation and charge|旋转与电荷|घूर्णन और आवेश|Rotación y carga|الدوران والشحنة
Instrumentação|Instrumentation|仪表显示|उपकरण प्रदर्शन|Instrumentación|عرض الأجهزة
Minimalista|Minimalist|极简|न्यूनतम|Minimalista|بسيط
Cinematográfico|Cinematic|电影感|सिनेमाई|Cinematográfico|سينمائي
Científico|Scientific|科学|वैज्ञानिक|Científico|علمي
Completo|Full|完整|पूरा|Completo|كامل
Projeção no vidro|Glass projection|玻璃投影|काँच पर प्रक्षेपण|Proyección en el cristal|الإسقاط على الزجاج
Intensidade do HUD|HUD intensity|抬头显示强度|HUD की तीव्रता|Intensidad del HUD|شدة شاشة العرض
Trajetória da câmera|Camera path|相机轨迹|कैमरे का पथ|Trayectoria de cámara|مسار الكاميرا
Do cenário|From scene|场景默认|दृश्य से|Del escenario|من المشهد
Sobrevoo orbital|Orbital flyover|轨道飞越|कक्षीय उड़ान|Sobrevuelo orbital|تحليق مداري
Órbita polar|Polar orbit|极地轨道|ध्रुवीय कक्षा|Órbita polar|مدار قطبي
Perseguir nave|Follow spacecraft|跟随飞船|अंतरिक्षयान का अनुसरण|Seguir nave|تتبّع المركبة
Contemplativa|Contemplative|静观|शांत अवलोकन|Contemplativa|تأملي
Cadeias de montanhas|Mountain ranges|山脉|पर्वत श्रृंखलाएँ|Cadenas montañosas|سلاسل جبلية
Altura das montanhas|Mountain height|山脉高度|पहाड़ों की ऊँचाई|Altura de las montañas|ارتفاع الجبال
Distância do buraco negro|Black hole distance|黑洞距离|कृष्ण विवर की दूरी|Distancia del agujero negro|المسافة إلى الثقب الأسود
Supersampling|Supersampling|超采样|सुपर सैंपलिंग|Supermuestreo|أخذ عينات فائقة
Desempenho|Performance|性能|प्रदर्शन|Rendimiento|الأداء
Equilibrado|Balanced|均衡|संतुलित|Equilibrado|متوازن
Alta|High|高|उच्च|Alta|عالية
Ultra|Ultra|超高|अति उच्च|Ultra|فائقة
Colimação dos jatos|Jet collimation|喷流准直|जेट संरेखण|Colimación de los chorros|حصر النفاثات
Intensidade dos jatos|Jet intensity|喷流强度|जेट की तीव्रता|Intensidad de los chorros|شدة النفاثات
Filamentos magnéticos|Magnetic filaments|磁性丝状结构|चुंबकीय तंतु|Filamentos magnéticos|الخيوط المغناطيسية
Interferência do sinal|Signal interference|信号干扰|सिग्नल व्यतिकरण|Interferencia de señal|تداخل الإشارة
Detalhe da nave|Spacecraft detail|飞船细节|अंतरिक्षयान का विवरण|Detalle de la nave|تفاصيل المركبة
Cabine de voo|Flight cockpit|驾驶舱|उड़ान कॉकपिट|Cabina de vuelo|قمرة القيادة
Distorção óptica|Optical distortion|光学畸变|प्रकाशीय विकृति|Distorsión óptica|التشوه البصري
Força da gravidade|Gravity strength|重力强度|गुरुत्वाकर्षण बल|Fuerza de gravedad|قوة الجاذبية
Sem cabine|No cockpit|无驾驶舱|बिना कॉकपिट|Sin cabina|دون قمرة
Com cabine|With cockpit|带驾驶舱|कॉकपिट सहित|Con cabina|مع قمرة
Câmera de bordo|Onboard camera|机载相机|यान पर कैमरा|Cámara a bordo|كاميرا على متن المركبة
Voo de aproximação|Approach flight|接近飞行|निकट आने की उड़ान|Vuelo de aproximación|رحلة الاقتراب
Desligado|Off|关闭|बंद|Desactivado|متوقف
`.trim().split('\n').map(row => {
    const [source, ...translations] = row.split('|');
    return [source, translations];
  }));
  const supplemental = `
Oceano Relativístico|Relativistic Ocean|相对论海洋|सापेक्षिक महासागर|Océano relativista|محيط نسبي
Gigante Silencioso|Silent Giant|寂静巨星|मौन दानव|Gigante silencioso|العملاق الصامت
Mar de Plasma|Plasma Sea|等离子海|प्लाज्मा का सागर|Mar de plasma|بحر البلازما
Cabine|Cabin|驾驶舱|केबिन|Cabina|المقصورة
Última Luz|Last Light|最后之光|अंतिम प्रकाश|Última luz|الضوء الأخير
Física|Physics|物理|भौतिकी|Física|الفيزياء
Plasma|Plasma|等离子体|प्लाज्मा|Plasma|البلازما
Fotografia|Photography|摄影|छायांकन|Fotografía|التصوير
Objetos celestes|Celestial objects|天体|खगोलीय पिंड|Objetos celestes|الأجرام السماوية
Dilatação temporal|Time dilation|时间膨胀|समय विस्तारण|Dilatación temporal|تمدد الزمن
HUD e cabine|HUD and cabin|平视显示与驾驶舱|HUD और केबिन|HUD y cabina|شاشة العرض والمقصورة
Reatividade musical|Music reactivity|音乐响应|संगीत प्रतिक्रिया|Reactividad musical|التفاعل مع الموسيقى
Paleta do disco|Disk palette|圆盘配色|डिस्क का रंगपट|Paleta del disco|ألوان القرص
Azul Relativístico|Relativistic Blue|相对论蓝|सापेक्षिक नीला|Azul relativista|أزرق نسبي
Densidade do plasma|Plasma density|等离子体密度|प्लाज्मा घनत्व|Densidad del plasma|كثافة البلازما
Transparência|Transparency|透明度|पारदर्शिता|Transparencia|الشفافية
Iluminação do disco|Disk lighting|圆盘照明|डिस्क की रोशनी|Iluminación del disco|إضاءة القرص
Tempo de adaptação|Adaptation time|适应时间|अनुकूलन समय|Tiempo de adaptación|وقت التكيف
Duração dos planos|Shot duration|镜头时长|शॉट की अवधि|Duración de planos|مدة اللقطات
Duração da queda|Fall duration|下落时长|गिरावट की अवधि|Duración de la caída|مدة السقوط
Ao final da queda|At end of fall|下落结束时|गिरावट के अंत में|Al final de la caída|عند نهاية السقوط
Repetir|Repeat|重复|दोहराएँ|Repetir|تكرار
Permanecer no escuro|Stay in darkness|保持黑暗|अंधेरे में रहें|Permanecer en la oscuridad|البقاء في الظلام
Reiniciar queda|Restart fall|重新下落|गिरावट फिर शुरू करें|Reiniciar caída|إعادة بدء السقوط
Planetas e luas|Planets and moons|行星与卫星|ग्रह और चंद्रमा|Planetas y lunas|الكواكب والأقمار
Nave de exploração|Exploration ship|探索飞船|अन्वेषण यान|Nave de exploración|سفينة استكشاف
Reflexos no vidro|Glass reflections|玻璃反射|काँच में प्रतिबिंब|Reflejos en el vidrio|انعكاسات الزجاج
Intensidade cinematográfica|Cinematic intensity|电影效果强度|सिनेमाई तीव्रता|Intensidad cinematográfica|الشدة السينمائية
Resposta do plasma|Plasma response|等离子体响应|प्लाज्मा प्रतिक्रिया|Respuesta del plasma|استجابة البلازما
Mostrar cabine|Show cabin|显示驾驶舱|केबिन दिखाएँ|Mostrar cabina|إظهار المقصورة
Intensidade das ondas|Wave intensity|波浪强度|तरंग तीव्रता|Intensidad de las ondas|شدة الموجات
Campo de visão|Field of view|视野|दृश्य क्षेत्र|Campo de visión|مجال الرؤية
★ Histórico 3D · visual.js|★ 3D History · visual.js|★ 3D 历史 · visual.js|★ 3D इतिहास · visual.js|★ Historial 3D · visual.js|★ سجل ثلاثي الأبعاد · visual.js
Histórico 3D|3D History|3D 历史|3D इतिहास|Historial 3D|سجل ثلاثي الأبعاد
Rádios · frequência recursiva|Radios · recursive frequency|收音机 · 递归频率|रेडियो · रिकर्सिव आवृत्ति|Radios · frecuencia recursiva|أجهزة الراديو · التردد التكراري
Caleidoscópio · pétalas em transe|Kaleidoscope · petals in a trance|万花筒 · 迷幻花瓣|कैलिडोस्कोप · झूमती पंखुड़ियाँ|Caleidoscopio · pétalos en trance|المشكال · بتلات حالمة
Caleidoscópio · mandala líquida|Kaleidoscope · liquid mandala|万花筒 · 流体曼陀罗|कैलिडोस्कोप · तरल मंडल|Caleidoscopio · mandala líquida|المشكال · ماندالا سائلة
Sofá · trama pulsante|Couch · pulsing weave|沙发 · 脉动织纹|सोफ़ा · धड़कती बुनावट|Sofá · trama pulsante|الأريكة · نسيج نابض
Sofá · ondas de veludo|Couch · velvet waves|沙发 · 丝绒波浪|सोफ़ा · मखमली लहरें|Sofá · ondas de terciopelo|الأريكة · أمواج مخملية
Substrate · tinta mineral|Substrate · mineral ink|裂纹 · 矿物墨水|दरारें · खनिज स्याही|Fracturas · tinta mineral|تشققات · حبر معدني
Mandala · tinta e luz|Mandala · ink and light|曼陀罗 · 墨与光|मंडल · स्याही और प्रकाश|Mandala · tinta y luz|ماندالا · حبر وضوء
Tapeçaria · emissão estéreo|Tapestry · stereo emission|织锦 · 立体声|टेपेस्ट्री · स्टीरियो|Tapiz · emisión estéreo|نسيج · انبعاث ستيريو
O corte de frequências é vertical. O histórico de cada canal flui do centro para seu lado. Em mono, os canais se espelham.|The frequency slice is vertical. Each channel’s history flows outward from the center to its side. In mono, the channels mirror each other.|频率剖面竖直排列，左右声道的历史各自从中心向两侧流动。单声道时两侧互为镜像。|आवृत्ति का कट लंबवत है। हर चैनल का इतिहास बीच से अपनी ओर बहता है। मोनो में दोनों चैनल एक-दूसरे का प्रतिबिंब हैं।|El corte de frecuencias es vertical. El historial de cada canal fluye del centro hacia su lado. En mono, los canales se reflejan.|مقطع الترددات عمودي. يتدفق سجل كل قناة من المركز نحو جانبها. في الوضع الأحادي، تنعكس القناتان إحداهما عن الأخرى.
Tapeçaria · blocos laterais|Tapestry · lateral blocks|织锦 · 两侧色块|टेपेस्ट्री · पार्श्व खंड|Tapiz · bloques laterales|نسيج · كتل جانبية
Tapestry 2 · Wow!|Tapestry 2 · Wow!|织锦 2 · Wow!|टेपेस्ट्री 2 · Wow!|Tapiz 2 · Wow!|نسيج ٢ · Wow!
As células da Tapeçaria original fluem do centro para as bordas. Clique no palco para inverter o fluxo.|The original Tapestry cells flow from the center to the edges. Click the stage to reverse the flow.|原版织锦的色块从中心流向边缘。点击画面可反转流向。|मूल टेपेस्ट्री की कोशिकाएँ बीच से किनारों की ओर बहती हैं। दिशा उलटने के लिए मंच पर क्लिक करें।|Las celdas del Tapiz original fluyen del centro a los bordes. Haz clic en el escenario para invertir el flujo.|تتدفق خلايا النسيج الأصلية من الوسط إلى الحواف. انقر على اللوحة لعكس الاتجاه.
Frequências em preto e branco, impressas em caracteres que somem aos poucos. Inspirado no registro do sinal Wow!.|Black-and-white frequencies printed as characters that gradually fade. Inspired by the Wow! signal printout.|黑白频率字符逐渐淡去，灵感来自 Wow! 信号的打印记录。|श्वेत-श्याम आवृत्तियाँ धीरे मिटते अक्षरों में छपती हैं। प्रेरणा Wow! सिग्नल के प्रिंटआउट से।|Frecuencias en blanco y negro impresas como caracteres que se desvanecen. Inspirado en el registro de la señal Wow!|تُطبع الترددات بالأبيض والأسود في حروف تتلاشى تدريجيًا، بإلهام من سجل إشارة Wow!
Perlin · correntes musicais|Perlin · musical currents|Perlin · 音乐流|Perlin · संगीत की धाराएँ|Perlin · corrientes musicales|Perlin · تيارات موسيقية
Shader · Jardim fractal|Shader · fractal garden|着色器 · 分形花园|शेडर · फ्रैक्टल उद्यान|Shader · jardín fractal|مظلّل · حديقة كسورية
Nuvens · camadas de vento|Clouds · layers of wind|云海 · 分层风场|बादल · हवा की परतें|Nubes · capas de viento|السحب · طبقات الرياح
Violão · madeira e ressonância|Guitar · wood and resonance|吉他 · 木质与共鸣|गिटार · लकड़ी और अनुनाद|Guitarra · madera y resonancia|الغيتار · خشب ورنين
Handdrawing · sismógrafo à mão|Handdrawing · hand-drawn seismograph|手绘 · 手绘地震仪|हैंडड्रॉइंग · हाथ से बना भूकंपमापी|Dibujo a mano · sismógrafo a mano|رسم يدوي · راسم اهتزازات
Handdrawing · sismógrafo rítmico|Handdrawing · rhythmic seismograph|手绘 · 节奏地震仪|हैंडड्रॉइंग · लयबद्ध भूकंपमापी|Dibujo a mano · sismógrafo rítmico|رسم يدوي · راسم اهتزازات إيقاعي
O traço é menor e a caneta inverte o sentido com mais frequência quando o andamento sobe. P pausa o traço e C limpa o papel.|The trace is smaller and the pen reverses more often as the tempo rises. P pauses the trace and C clears it.|轨迹更小，节奏加快时画笔更频繁地反向。P 暂停，C 清除。|रेखा छोटी है और गति बढ़ने पर कलम अधिक बार दिशा बदलती है। P से रोकें, C से मिटाएँ।|El trazo es más pequeño y la pluma cambia de sentido más a menudo al subir el tempo. P pausa el trazo; C lo borra.|الأثر أصغر، ويعكس القلم اتجاهه بوتيرة أعلى مع تسارع الإيقاع. يوقف P الرسم مؤقتًا ويمسحه C.
Infinity · desenho por frequência|Infinity · drawing by frequency|Infinity · 频率绘图|Infinity · आवृत्ति से चित्र|Infinity · dibujo por frecuencia|Infinity · الرسم بالتردد
Sofá · trama setentista|Couch · seventies weave|沙发 · 七十年代织纹|सोफ़ा · सत्तर के दशक की बुनावट|Sofá · trama setentera|الأريكة · نسيج السبعينيات
Bordado · picos de linha|Embroidery · thread peaks|刺绣 · 丝线峰值|कढ़ाई · धागे की चोटियाँ|Bordado · picos de hilo|التطريز · قمم الخيوط
Movimento e flashes|Motion and flashes|运动和闪烁|गति और चमक|Movimiento y destellos|الحركة والوميض
Reduzidos|Reduced|减少|कम|Reducidos|مخفّض
Fósforo|Phosphor|荧光粉|फ़ॉस्फ़र|Fósforo|الفوسفور
Ativar HDR|Enable HDR|启用 HDR|HDR चालू करें|Activar HDR|تفعيل HDR
Usar SDR|Use SDR|使用 SDR|SDR इस्तेमाल करें|Usar SDR|استخدام SDR
Carcaça|Housing|外壳|आवरण|Carcasa|الهيكل
Aço escovado|Brushed steel|拉丝钢|ब्रश्ड स्टील|Acero cepillado|فولاذ مصقول
Madeira|Wood|木材|लकड़ी|Madera|خشب
Plástico|Plastic|塑料|प्लास्टिक|Plástico|بلاستيك
Acrílico|Acrylic|亚克力|ऐक्रेलिक|Acrílico|أكريليك
Metal pintado|Painted metal|喷漆金属|रंगा हुआ धातु|Metal pintado|معدن مطلي
Sem carcaça|No housing|无外壳|बिना आवरण|Sin carcasa|دون هيكل
Luz de fundo|Backlight|背光|बैकलाइट|Luz de fondo|الإضاءة الخلفية
Brilho da borda|Bezel brightness|边框亮度|किनारे की चमक|Brillo del marco|سطوع الإطار
Emissão|Emission|发光|उत्सर्जन|Emisión|الانبعاث
Pico HDR|HDR peak|HDR 峰值|HDR पीक|Pico HDR|ذروة HDR
Grade e textura|Grid and texture|栅格与纹理|ग्रिड और बनावट|Rejilla y textura|الشبكة والملمس
Dispersão da luz|Light scattering|光散射|प्रकाश प्रकीर्णन|Dispersión de luz|تشتت الضوء
Vidro fumê|Smoked glass|烟色玻璃|धुँधला काँच|Cristal ahumado|زجاج داكن
Torre|Tower|塔式|टावर|Torre|برج
Paleta|Palette|调色板|पैलेट|Paleta|لوحة الألوان
Semáforo|Traffic lights|信号灯|ट्रैफिक लाइट|Semáforo|إشارة المرور
Pacífico|Pacific|太平洋|प्रशांत|Pacífico|المحيط الهادئ
Cobre|Copper|铜|तांबा|Cobre|نحاس
Desfoque do vidro|Glass blur|玻璃模糊|काँच का धुंधलापन|Desenfoque del cristal|ضبابية الزجاج
Brilho HDR intenso|HDR boost|HDR 亮度增强|HDR चमक बढ़ाएँ|Brillo HDR intenso|سطوع HDR مكثف
Display envelhecido|Aged display|老化显示屏|पुराना डिस्प्ले|Pantalla envejecida|شاشة قديمة
Mau contato|Loose contact|接触不良|ढीला संपर्क|Falso contacto|اتصال متقطع
Desgaste|Wear|老化|घिसाव|Desgaste|التآكل
Instabilidade|Instability|不稳定性|अस्थिरता|Inestabilidad|عدم الاستقرار
Vibração|Vibration|振动|कंपन|Vibración|الاهتزاز
Efeitos artísticos|Artistic effects|艺术效果|कलात्मक प्रभाव|Efectos artísticos|المؤثرات الفنية
Exposição|Exposure|曝光|एक्सपोज़र|Exposición|التعريض
Persistência|Persistence|余辉|स्थायित्व|Persistencia|الاستمرارية
Saída|Output|输出|आउटपुट|Salida|الإخراج
Reflexos|Reflections|反射|प्रतिबिंब|Reflejos|الانعكاسات
Verde|Green|绿色|हरा|Verde|أخضر
Ciano|Cyan|青色|सियान|Cian|سماوي
Âmbar|Amber|琥珀色|अंबर|Ámbar|كهرماني
Vermelho|Red|红色|लाल|Rojo|أحمر
Pulso de luz|Light pulse|光脉冲|प्रकाश स्पंदन|Pulso de luz|نبضة ضوء
Onda no vidro|Glass ripple|玻璃波纹|काँच पर लहर|Onda en el cristal|موجة على الزجاج
Eletrônica e mecânica|Electronics and mechanics|电子和机械|इलेक्ट्रॉनिक्स और यांत्रिकी|Electrónica y mecánica|الإلكترونيات والميكانيكا
Vidro e saída|Glass and output|玻璃和输出|काँच और आउटपुट|Cristal y salida|الزجاج والإخراج
VFD|VFD|VFD|VFD|VFD|VFD
33 variantes de mostradores fluorescentes. Clique no visor para alternar FPS, hora e data.|33 fluorescent display variants. Click the display to cycle through FPS, time and date.|33 种荧光显示样式。点击显示屏可切换帧率、时间和日期。|फ़्लोरोसेंट डिस्प्ले के 33 रूप। FPS, समय और तारीख के बीच बदलने के लिए डिस्प्ले पर क्लिक करें।|33 variantes de pantallas fluorescentes. Haz clic en la pantalla para alternar entre FPS, hora y fecha.|33 نوعًا من الشاشات الفلورية. انقر على الشاشة للتبديل بين معدل الإطارات والوقت والتاريخ.
Observatório|Observatory|观测站|वेधशाला|Observatorio|مرصد
Matriz|Matrix|点阵|मैट्रिक्स|Matriz|مصفوفة
Monitor|Monitor|监听|मॉनिटर|Monitor|مراقب
Fita|Tape|磁带|टेप|Cinta|شريط
Catedral|Cathedral|教堂|कैथेड्रल|Catedral|كاتدرائية
Fase|Phase|相位|फ़ेज़|Fase|طور
Horizonte|Horizon|地平线|क्षितिज|Horizonte|أفق
Iso|Iso|等轴|आइसो|Iso|مجسم
Órbita|Orbit|轨道|कक्षा|Órbita|مدار
Aquário|Aquarium|水族箱|एक्वेरियम|Acuario|حوض
Campo|Field|磁场|क्षेत्र|Campo|مجال
Túnel|Tunnel|隧道|सुरंग|Túnel|نفق
Relevo|Terrain|地形|भूभाग|Relieve|تضاريس
Pontos|Dots|光点|बिंदु|Puntos|نقاط
Analog Rhythm|Analog Rhythm|模拟节奏|एनालॉग रिदम|Ritmo analógico|إيقاع تناظري
Do ponteiro ao fósforo. A câmera percorre um aparelho estéreo no ritmo da música.|From needle to phosphor. The camera moves across a stereo in time with the music.|从指针到荧光屏，镜头随音乐节拍扫过立体声音响。|सुई से फ़ॉस्फ़र तक। कैमरा संगीत की ताल पर स्टीरियो पर घूमता है।|De la aguja al fósforo. La cámara recorre un equipo estéreo al ritmo de la música.|من المؤشر إلى الفوسفور. تتحرك الكاميرا عبر جهاز ستيريو على إيقاع الموسيقى.
VU|VU|VU|VU|VU|VU
Torre 10|Torre 10|Torre 10|Torre 10|Torre 10|Torre 10
Fan 78|Fan 78|Fan 78|Fan 78|Fan 78|Fan 78
Dual 88|Dual 88|Dual 88|Dual 88|Dual 88|Dual 88
Silver 80|Silver 80|Silver 80|Silver 80|Silver 80|Silver 80
Mini 5|Mini 5|Mini 5|Mini 5|Mini 5|Mini 5
RX 90|RX 90|RX 90|RX 90|RX 90|RX 90
UX 46|UX 46|UX 46|UX 46|UX 46|UX 46
Quartz 50|Quartz 50|Quartz 50|Quartz 50|Quartz 50|Quartz 50
DSP 90|DSP 90|DSP 90|DSP 90|DSP 90|DSP 90
Prism 70|Prism 70|Prism 70|Prism 70|Prism 70|Prism 70
DIN 80|DIN 80|DIN 80|DIN 80|DIN 80|DIN 80
Red X|Red X|Red X|Red X|Red X|Red X
Blue 14|Blue 14|Blue 14|Blue 14|Blue 14|Blue 14
Trilogy 19|Trilogy 19|Trilogy 19|Trilogy 19|Trilogy 19|Trilogy 19
Scope 76|Scope 76|Scope 76|Scope 76|Scope 76|Scope 76
VU Studio|VU Studio|录音室 VU|VU स्टूडियो|VU Estudio|استوديو VU
VU Nocturne|VU Nocturne|夜光 VU|VU नॉक्टर्न|VU Nocturno|ليلي VU
Proto 07|Proto 07|原型 07|प्रोटो 07|Proto 07|نموذج 07
Leitura|Readout|读数|रीडिंग|Lectura|قراءة
Hora|Time|时间|समय|Hora|الوقت
Hora e data|Time and date|时间和日期|समय और तारीख|Hora y fecha|الوقت والتاريخ
Barras clássicas|Classic bars|经典条形|पारंपरिक बार|Barras clásicas|أشرطة كلاسيكية
VFD · observatório de fósforo|VFD · phosphor observatory|VFD · 荧光观测站|VFD · फ़ॉस्फ़र वेधशाला|VFD · observatorio de fósforo|VFD · مرصد الفوسفور
VFD · matriz de pixels|VFD · pixel matrix|VFD · 像素矩阵|VFD · पिक्सेल मैट्रिक्स|VFD · matriz de píxeles|VFD · مصفوفة البكسلات
Polarizer · tensões de luz|Polarizer · tensions of light|偏振器 · 光的张力|पोलराइज़र · प्रकाश का तनाव|Polarizador · tensiones de luz|المستقطب · توترات الضوء
Tinta · sprays e gotas|Paint · sprays and drops|颜料 · 喷雾与液滴|रंग · फुहारें और बूँदें|Pintura · aerosoles y gotas|الطلاء · رذاذ وقطرات
Sound Waves · matéria em interferência|Sound Waves · interfering matter|声波 · 物质干涉|ध्वनि तरंगें · पदार्थ में व्यतिकरण|Ondas sonoras · materia en interferencia|الموجات الصوتية · تداخل المادة
Aurora · cortinas espectrais|Aurora · spectral curtains|极光 · 频谱帷幕|ऑरोरा · स्पेक्ट्रम के पर्दे|Aurora · cortinas espectrales|الشفق · ستائر طيفية
Lissajous · néon XY|Lissajous · neon XY|李萨如 · 霓虹 XY|लिसाजू · नियॉन XY|Lissajous · neón XY|ليساژو · نيون XY
Moiré · interferência|Moiré · interference|摩尔纹 · 干涉|मोइरे · व्यतिकरण|Muaré · interferencia|مواريه · تداخل
Moiré Fluido · zoom e metamorfose|Fluid Moiré · zoom and metamorphosis|流体摩尔纹 · 缩放与变形|तरल मोइरे · ज़ूम और रूपांतरण|Muaré fluido · zoom y metamorfosis|مواريه سائل · تقريب وتحول
Moiré fluido|Fluid Moiré|流体摩尔纹|तरल मोइरे|Muaré fluido|مواريه سائل
Túnel prismático · AVS|Prismatic tunnel · AVS|棱镜隧道 · AVS|प्रिज़्मीय सुरंग · AVS|Túnel prismático · AVS|نفق منشوري · AVS
Caleidoscópio · seda|Kaleidoscope · silk|万花筒 · 丝绸|कैलिडोस्कोप · रेशम|Caleidoscopio · seda|المشكال · حرير
Caleidoscópio · vitral|Kaleidoscope · stained glass|万花筒 · 彩色玻璃|कैलिडोस्कोप · रंगीन काँच|Caleidoscopio · vitral|المشكال · زجاج معشّق
Braseiro · fogo vivo|Brazier · live fire|火盆 · 跳动火焰|अँगीठी · जीवंत आग|Brasero · fuego vivo|المجمرة · نار متقدة
Polar · tear espectral|Polar · spectral loom|极坐标 · 频谱织机|ध्रुवीय · स्पेक्ट्रम का करघा|Polar · telar espectral|قطبي · منسج طيفي
Polar · rosas luminosas|Polar · luminous roses|极坐标 · 发光玫瑰|ध्रुवीय · चमकते गुलाब|Polar · rosas luminosas|قطبي · ورود مضيئة
Color Mix · sirenes na noite|Color Mix · sirens at night|色彩混合 · 夜间警灯|रंग मिश्रण · रात में सायरन|Mezcla de color · sirenas en la noche|مزج الألوان · أضواء الطوارئ ليلًا
Color Mix · tinta CMY|Color Mix · CMY ink|色彩混合 · CMY 墨水|रंग मिश्रण · CMY स्याही|Mezcla de color · tinta CMY|مزج الألوان · حبر CMY
Hyperdrive · nascedouro musical|Hyperdrive · musical origin|超空间引擎 · 音乐起源|हाइपरड्राइव · संगीत का उद्गम|Hyperdrive · origen musical|المحرّك الفائق · منبع الموسيقى
Fractal · Julia|Fractal · Julia|分形 · 朱利亚集|फ्रैक्टल · जूलिया|Fractal · Julia|كسورية · جوليا
Fractal · Mandelbrot|Fractal · Mandelbrot|分形 · 曼德博集|फ्रैक्टल · मैंडलब्रॉट|Fractal · Mandelbrot|كسورية · ماندلبروت
Arrays|Arrays|阵列|ऐरे|Matrices|مصفوفات
Repita uma peça em 3D. Combine trajetórias, materiais e torção com a música.|Repeat a 3D shape. Combine paths, materials and twist with music.|重复三维形状。让路径、材质和扭转随音乐变化。|एक त्रि-आयामी आकृति दोहराएँ। संगीत के साथ पथ, सामग्री और घुमाव मिलाएँ।|Repite una pieza en 3D. Combina trayectorias, materiales y torsión con la música.|كرّر شكلاً ثلاثي الأبعاد وادمج المسارات والخامات والالتواء مع الموسيقى.
Coroa torcida|Twisted crown|扭转冠环|घुमावदार मुकुट|Corona torcida|تاج ملتف
Nó de trevo|Trefoil knot|三叶结|त्रिपर्ण गाँठ|Nudo de trébol|عقدة ثلاثية
Túnel infinito|Infinite tunnel|无限隧道|अनंत सुरंग|Túnel infinito|نفق لا نهائي
Dupla hélice|Double helix|双螺旋|दोहरी कुंडली|Doble hélice|لولب مزدوج
Círculo|Circle|圆形|वृत्त|Círculo|دائرة
Metal escovado|Brushed metal|拉丝金属|ब्रश की हुई धातु|Metal cepillado|معدن مصقول
Escuta|Listening|聆听|सुनने का मोड|Escucha|الاستماع
Seguir linha|Follow line|跟随声部|धुन का अनुसरण|Seguir línea|تتبّع اللحن
Fixar frequência|Lock frequency|锁定频率|आवृत्ति लॉक करें|Fijar frecuencia|تثبيت التردد
Frequência em Hz (0 captura o pico)|Frequency in Hz (0 captures the peak)|频率 Hz（0 捕捉峰值）|आवृत्ति Hz (0 पर शिखर पकड़ें)|Frecuencia en Hz (0 captura el pico)|التردد بالهرتز (0 يلتقط الذروة)
Solo|Solo|独奏|एकल|Solo|منفرد
Conjunto|Ensemble|合奏|समूह|Conjunto|مجموعة
Laboratório|Laboratory|实验室|प्रयोगशाला|Laboratorio|مختبر
Porcelana|Porcelain|瓷器|चीनी मिट्टी|Porcelana|خزف
Neon|Neon|霓虹|नियॉन|Neón|نيون
Iridescente|Iridescent|虹彩|इंद्रधनुषी|Iridiscente|قزحي
Trajetória|Path|路径|पथ|Trayectoria|مسار
Peça|Shape|形状|आकृति|Pieza|قطعة
Material|Material|材质|सामग्री|Material|خامة
Cópias|Copies|副本|प्रतियाँ|Copias|نسخ
Distância entre peças|Spacing|间距|दूरी|Separación|التباعد
Escala da peça|Shape scale|形状比例|आकृति का आकार|Escala de la pieza|حجم القطعة
Espessura do perfil|Profile thickness|截面厚度|प्रोफ़ाइल की मोटाई|Grosor del perfil|سماكة المقطع
Fractal|Fractal|分形|फ्रैक्टल|Fractal|كسورية
Escolha a geometria e deixe a música alterar a fórmula, a cor ou a profundidade.|Choose a geometry and let music change the formula, color or depth.|选择几何形状，让音乐改变公式、颜色或深度。|आकृति चुनें और संगीत से सूत्र, रंग या गहराई बदलें।|Elige la geometría y deja que la música cambie la fórmula, el color o la profundidad.|اختر الشكل ودع الموسيقى تغيّر المعادلة أو اللون أو العمق.
Estrela · Pentaflake|Star · Pentaflake|五角星分形|तारा · पेंटाफ्लेक|Estrella · Pentaflake|نجمة خماسية
Neve · Koch|Koch snowflake|科赫雪花|कोख हिमकण|Copo de Koch|ندفة كوخ
Árvore binária|Binary tree|二叉树|द्विआधारी पेड़|Árbol binario|شجرة ثنائية
Hilbert|Hilbert|希尔伯特|हिल्बर्ट|Hilbert|هيلبرت
Dragão de Heighway|Heighway dragon|海威龙|हाइवे ड्रैगन|Dragón de Heighway|تنين هايواي
Curva de Lévy|Lévy curve|莱维曲线|लेवी वक्र|Curva de Lévy|منحنى ليفي
Gosper|Gosper|高斯帕|गोस्पर|Gosper|غوسبر
Resposta à música|Music response|音乐响应|संगीत की प्रतिक्रिया|Respuesta musical|الاستجابة للموسيقى
Combinada|Combined|组合|संयुक्त|Combinada|مدمجة
Fórmula|Formula|公式|सूत्र|Fórmula|المعادلة
Cor|Color|颜色|रंग|Color|اللون
Profundidade|Depth|深度|गहराई|Profundidad|العمق
Impacto|Impact|冲击|प्रभाव|Impacto|التأثير
Giro musical|Musical spin|音乐旋转|संगीत पर घुमाव|Giro musical|دوران موسيقي
Atraso do giro (s)|Spin delay (s)|旋转延迟（秒）|घुमाव में देरी (सेकंड)|Retardo del giro (s)|تأخير الدوران (ث)
Só fórmula|Formula only|仅公式|केवल सूत्र|Solo fórmula|المعادلة فقط
Só cor|Color only|仅颜色|केवल रंग|Solo color|اللون فقط
Só profundidade|Depth only|仅深度|केवल गहराई|Solo profundidad|العمق فقط
Sem áudio|No audio|无音频|बिना ऑडियो|Sin audio|بدون صوت
Explore os conjuntos de Julia e Mandelbrot com movimento guiado pela música.|Explore the Julia and Mandelbrot sets with motion driven by the music.|探索随音乐律动的朱利亚集和曼德博集。|संगीत की लय के साथ बदलते जूलिया और मैंडलब्रॉट समुच्चयों को देखें।|Explora los conjuntos de Julia y Mandelbrot con movimiento guiado por la música.|استكشف مجموعتي جوليا وماندلبروت بحركة يقودها إيقاع الموسيقى.
Julia|Julia|朱利亚集|जूलिया|Julia|جوليا
Contornos|Contours|轮廓|समोच्च|Contornos|الخطوط الكنتورية
Mandelbrot|Mandelbrot|曼德博集|मैंडलब्रॉट|Mandelbrot|ماندلبروت
Lorenz · seda caótica|Lorenz · chaotic silk|洛伦兹 · 混沌丝绸|लॉरेंज़ · अराजक रेशम|Lorenz · seda caótica|لورنتز · حرير فوضوي
Lorenz · órbitas gêmeas|Lorenz · twin orbits|洛伦兹 · 双生轨道|लॉरेंज़ · जुड़वाँ कक्षाएँ|Lorenz · órbitas gemelas|لورنتز · مداران توأمان
Pontos · tinta permanente|Dots · permanent ink|点阵 · 永久墨水|बिंदु · स्थायी स्याही|Puntos · tinta permanente|نقاط · حبر دائم
Terreno · mundo musical|Terrain · musical world|地形 · 音乐世界|भूभाग · संगीतमय दुनिया|Terreno · mundo musical|تضاريس · عالم موسيقي
AVS · Bass Spin néon|AVS · neon Bass Spin|AVS · 霓虹 Bass Spin|AVS · नियॉन Bass Spin|AVS · Bass Spin de neón|AVS · Bass Spin بالنيون
Psicodélico · plasma líquido|Psychedelic · liquid plasma|迷幻 · 流体等离子|साइकेडेलिक · तरल प्लाज़्मा|Psicodélico · plasma líquido|خيالي · بلازما سائلة
Micélio · raízes por frequência|Mycelium · roots by frequency|菌丝体 · 频率之根|मायसीलियम · आवृत्ति से जड़ें|Micelio · raíces por frecuencia|الغزل الفطري · جذور حسب التردد
Lounge · veludo e vinho|Lounge · velvet and wine|休闲 · 丝绒与葡萄酒|लाउंज · मखमल और वाइन|Lounge · terciopelo y vino|استرخاء · مخمل ونبيذ
Negroni · líquido em órbita|Negroni · liquid in orbit|尼格罗尼 · 旋转液体|नेग्रोनी · कक्षा में तरल|Negroni · líquido en órbita|نيغروني · سائل يدور
Ambiente · brisa da sala de espera|Ambient · waiting-room breeze|氛围 · 候车室微风|ऐम्बिएंट · प्रतीक्षालय की हवा|Ambiental · brisa de la sala de espera|أجواء · نسيم غرفة الانتظار
Tapeçaria · espectrograma|Tapestry · spectrogram|织锦 · 声谱图|टेपेस्ट्री · स्पेक्ट्रोग्राम|Tapiz · espectrograma|نسيج · مخطط طيفي
Histórico de 30 segundos com bandas agrupadas e órbita automática no eixo Z.|30 seconds of history with grouped bands and an automatic orbit around the Z axis.|30 秒历史记录，频带分组，相机自动绕 Z 轴旋转。|समूहबद्ध बैंड और Z अक्ष के चारों ओर स्वचालित कैमरा घुमाव के साथ 30 सेकंड का इतिहास।|Historial de 30 segundos con bandas agrupadas y órbita automática en el eje Z.|سجل لمدة 30 ثانية مع نطاقات مجمعة ودوران تلقائي حول المحور Z.
Um rádio contém outro rádio no mostrador: sete níveis de recursão, grades de alto-falante, sintonia e vibração por frequência.|One radio contains another in its display, with seven recursive levels and speaker grilles that vibrate by frequency.|收音机屏幕中还有一台收音机，共七层递归，扬声器格栅随频率振动。|एक रेडियो के डिस्प्ले में दूसरा रेडियो है। सात रिकर्सिव स्तर हैं और स्पीकर की जाली आवृत्ति के साथ काँपती है।|Una radio contiene otra en su pantalla, con siete niveles de recursión y rejillas de altavoz que vibran según la frecuencia.|يحتوي الراديو على راديو آخر في شاشته، بسبعة مستويات تكرارية وشبكات مكبرات تهتز بحسب التردد.
Moiré com espessura, cores, ângulos, zoom e proporções seguindo alvos aleatórios independentes e suaves.|Moiré with thickness, colors, angles, zoom, and proportions that ease toward independent random targets.|摩尔纹的线条粗细、颜色、角度、缩放和比例分别平滑地趋向随机目标。|मोइरे की मोटाई, रंग, कोण, ज़ूम और अनुपात अलग-अलग यादृच्छिक लक्ष्यों की ओर धीरे बदलते हैं।|Muaré con grosor, colores, ángulos, zoom y proporciones que se acercan suavemente a objetivos aleatorios independientes.|تتغير سماكة تموّجات مواريه وألوانها وزواياها وتقريبها ونسبها بسلاسة نحو قيم عشوائية مستقلة.
Céu com 22 nuvens em camadas de profundidade, animais e objetos fofos. Mouse sopra; clique troca as pareidolias.|A sky with 22 clouds layered in depth, animals, and soft shapes. Move the mouse to blow and click to swap shapes.|22 朵云分布于不同深度，构成动物和柔软的物体。移动鼠标吹动云朵，点击切换形状。|आकाश की अलग-अलग परतों में 22 बादल, जीव और मुलायम आकार हैं। माउस घुमाने से हवा चलती है और क्लिक से आकार बदलते हैं।|Un cielo con 22 nubes en capas de profundidad, animales y formas suaves. Mueve el ratón para soplar y haz clic para cambiar las formas.|سماء بها 22 سحابة في طبقات متعددة، وحيوانات وأشكال ناعمة. حرّك الفأرة لتنفخ، وانقر لتبدّل الأشكال.
Escolha seu som|Choose your sound|选择声音来源|अपनी आवाज़ चुनें|Elige tu sonido|اختر صوتك
Fechar opções de áudio|Close audio options|关闭音频选项|ऑडियो विकल्प बंद करें|Cerrar opciones de audio|إغلاق خيارات الصوت
Música anterior|Previous track|上一首|पिछला गीत|Pista anterior|المقطع السابق
Próxima música|Next track|下一首|अगला गीत|Pista siguiente|المقطع التالي
Trocar música|Change track|切换歌曲|गीत बदलें|Cambiar de pista|تغيير المقطع
Toque para começar a ouvir|Tap to start listening|点按开始收听|सुनना शुरू करने के लिए टैप करें|Toca para empezar a escuchar|المس لبدء الاستماع
Automática|Automatic|自动|स्वचालित|Automática|تلقائية
Ative pelo menos dois presets para usar o shuffle.|Enable at least two presets to use shuffle.|至少启用两个预设才能随机切换。|शफ़ल के लिए कम से कम दो प्रीसेट चालू करें।|Activa al menos dos presets para usar el modo aleatorio.|فعّل إعدادين مسبقين على الأقل لاستخدام التبديل العشوائي.
Preset clássico · código editável|Classic preset · editable code|经典预设 · 可编辑代码|क्लासिक प्रीसेट · संपादन योग्य कोड|Preset clásico · código editable|إعداد كلاسيكي · شيفرة قابلة للتحرير
Erro ao aplicar · consulte o editor|Couldn't apply the preset. See the editor.|无法应用预设，请查看编辑器。|प्रीसेट लागू नहीं हुआ। संपादक देखें।|No se pudo aplicar el preset. Consulta el editor.|تعذّر تطبيق الإعداد. راجع المحرر.
Preset local · salvo neste navegador|Local preset · saved in this browser|本地预设 · 保存在此浏览器中|लोकल प्रीसेट · इसी ब्राउज़र में सहेजा गया|Preset local · guardado en este navegador|إعداد محلي · محفوظ في هذا المتصفح
Biblioteca · editáveis no WebStorm|Library · editable in WebStorm|预设库 · 可在 WebStorm 中编辑|लाइब्रेरी · WebStorm में संपादन योग्य|Biblioteca · editables en WebStorm|المكتبة · قابلة للتحرير في WebStorm
Rascunho guardado neste navegador|Draft saved in this browser|草稿已保存在此浏览器中|ड्राफ़्ट इसी ब्राउज़र में सहेजा गया|Borrador guardado en este navegador|حُفظت المسودة في هذا المتصفح
Sem espaço para guardar rascunho. Exporte seu código.|There's no room to save the draft. Export your code.|存储空间不足，无法保存草稿。请导出代码。|ड्राफ़्ट सहेजने के लिए जगह नहीं है। अपना कोड एक्सपोर्ट करें।|No hay espacio para guardar el borrador. Exporta tu código.|لا توجد مساحة لحفظ المسودة. صدّر الشيفرة.
Não foi possível recuperar este rascunho.|Couldn't restore this draft.|无法恢复此草稿。|यह ड्राफ़्ट वापस नहीं लाया जा सका।|No se pudo recuperar este borrador.|تعذّرت استعادة المسودة.
Novo rascunho · dê um nome e clique em Salvar local.|New draft · give it a name and click Save.|新草稿 · 输入名称并点击保存。|नया ड्राफ़्ट · नाम दें और सहेजें पर क्लिक करें।|Nuevo borrador · ponle un nombre y pulsa Guardar.|مسودة جديدة · اختر اسمًا واضغط حفظ.
Biblioteca exportada como JSON. Use Carregar presets para restaurar.|Library exported as JSON. Use Load presets to restore it.|预设库已导出为 JSON。使用加载预设可恢复。|लाइब्रेरी JSON में एक्सपोर्ट हुई। उसे वापस लाने के लिए प्रीसेट लोड करें।|Biblioteca exportada a JSON. Usa Cargar presets para restaurarla.|صُدّرت المكتبة بتنسيق JSON. استخدم تحميل الإعدادات لاستعادتها.
Seed aplicada. Salve o preset para guardá-la.|Seed applied. Save the preset to keep it.|种子已应用。保存预设即可保留。|सीड लागू हो गई। इसे रखने के लिए प्रीसेट सहेजें।|Semilla aplicada. Guarda el preset para conservarla.|طُبّقت البذرة. احفظ الإعداد للاحتفاظ بها.
Editor manual · arquivo não acompanhado|Manual editor · file watching off|手动编辑器 · 未监测文件|मैन्युअल संपादक · फ़ाइल के बदलाव ट्रैक नहीं हो रहे|Editor manual · seguimiento de archivo desactivado|محرر يدوي · مراقبة الملف متوقفة
Acompanhamento pausado|File watching paused|文件监测已暂停|फ़ाइल के बदलाव देखना रुका हुआ है|Seguimiento de archivo en pausa|مراقبة الملف متوقفة مؤقتًا
Animação que reage ao áudio. Clique para usar mouse e teclado.|Audio-reactive animation. Click to use mouse and keyboard.|音频响应动画。点击后可使用鼠标和键盘。|ध्वनि पर प्रतिक्रिया देने वाला ऐनिमेशन। माउस और कीबोर्ड इस्तेमाल करने के लिए क्लिक करें।|Animación que reacciona al audio. Haz clic para usar el ratón y el teclado.|حركة تستجيب للصوت. انقر لاستخدام الفأرة ولوحة المفاتيح.
Visual 3D: arraste para orbitar, scroll para zoom, setas para direção, R para restaurar|3D visual. Drag to orbit, scroll to zoom, use the arrow keys to steer or R to reset.|3D 视觉效果。拖动旋转，滚动缩放，方向键控制方向，按 R 重置。|3D दृश्य। घुमाने के लिए खींचें, ज़ूम के लिए स्क्रॉल करें, दिशा बदलने के लिए तीर कुंजियाँ दबाएँ और रीसेट के लिए R दबाएँ।|Visual 3D. Arrastra para orbitar, desplázate para acercar o alejar, usa las flechas para dirigir o R para restablecer.|عرض ثلاثي الأبعاد. اسحب للدوران، ومرّر للتكبير، واستخدم الأسهم للتوجيه أو R لإعادة الضبط.
Captura encerrada.|Capture ended.|捕获已结束。|कैप्चर समाप्त हुआ।|Captura finalizada.|انتهى الالتقاط.
Áudio compartilhado conectado nesta página.|Shared audio connected on this page.|共享音频已在此页面连接。|साझा ऑडियो इस पेज पर कनेक्ट हो गया।|Audio compartido conectado en esta página.|تم توصيل الصوت المشترك بهذه الصفحة.
Microfone conectado.|Microphone connected.|麦克风已连接。|माइक्रोफ़ोन कनेक्ट हो गया।|Micrófono conectado.|تم توصيل الميكروفون.
Compartilhamento cancelado. Você pode tentar novamente quando quiser.|Sharing canceled. You can try again whenever you're ready.|共享已取消。你可以随时重试。|शेयरिंग रद्द हुई। जब चाहें फिर कोशिश करें।|Compartir se canceló. Puedes volver a intentarlo cuando quieras.|أُلغيت المشاركة. يمكنك المحاولة مجددًا عندما تريد.
Áudio parado.|Audio stopped.|音频已停止。|ऑडियो रुक गया।|Audio detenido.|توقف الصوت.
Demo sintética visual · sem áudio real.|Synthetic visual demo · no live audio.|合成视觉演示 · 无真实音频。|कृत्रिम दृश्य डेमो · असली ऑडियो नहीं।|Demo visual sintética · sin audio real.|عرض تجريبي بصري بإشارة اصطناعية.
Música encerrada. Abra outro arquivo para continuar.|Playback ended. Open another file to continue.|播放已结束。打开其他文件即可继续。|संगीत समाप्त हुआ। जारी रखने के लिए कोई दूसरी फ़ाइल खोलें।|La música terminó. Abre otro archivo para continuar.|انتهت الموسيقى. افتح ملفًا آخر للمتابعة.
Não foi possível carregar p5.js. Confira sua conexão e recarregue.|Couldn't load p5.js. Check your connection and reload.|无法加载 p5.js。请检查连接并刷新。|p5.js लोड नहीं हुआ। अपना कनेक्शन जाँचें और फिर लोड करें।|No se pudo cargar p5.js. Comprueba tu conexión y recarga.|تعذّر تحميل p5.js. تحقّق من اتصالك وأعد تحميل الصفحة.
Não foi possível tocar. Escolha outro exemplo.|Couldn't play. Choose another sample.|无法播放。请选择其他示例。|संगीत नहीं चला। कोई और उदाहरण चुनें।|No se pudo reproducir. Elige otro ejemplo.|تعذّر التشغيل. اختر مقطعًا تجريبيًا آخر.
Reprodução cancelada|Playback canceled|播放已取消|प्लेबैक रद्द हुआ|Reproducción cancelada|أُلغي التشغيل
Arquivo indisponível|File unavailable|文件不可用|फ़ाइल उपलब्ध नहीं है|Archivo no disponible|الملف غير متاح
Análise indisponível|Analysis unavailable|分析不可用|विश्लेषण उपलब्ध नहीं है|Análisis no disponible|التحليل غير متاح
Permita a janela de captura no Chrome.|Allow the capture window in Chrome.|请在 Chrome 中允许打开捕获窗口。|Chrome में कैप्चर विंडो खोलने की अनुमति दें।|Permite la ventana de captura en Chrome.|اسمح بفتح نافذة الالتقاط في Chrome.
Na janela de captura, clique em Compartilhar. Depois mantenha-a aberta.|In the capture window, click Share and leave the window open.|在捕获窗口中点击共享，并保持窗口打开。|कैप्चर विंडो में साझा करें पर क्लिक करें और उसे खुला रखें।|En la ventana de captura, pulsa Compartir y déjala abierta.|اضغط مشاركة في نافذة الالتقاط واتركها مفتوحة.
Captura persistente inativa|Persistent capture inactive|持续捕获未开启|लगातार कैप्चर बंद है|Captura persistente inactiva|الالتقاط المستمر غير نشط
Compartilhamento encerrado · abra a janela de captura|Sharing ended · open the capture window|共享已结束 · 请打开捕获窗口|शेयरिंग समाप्त हुई · कैप्चर विंडो खोलें|Compartición finalizada · abre la ventana de captura|انتهت المشاركة · افتح نافذة الالتقاط
Motor suspenso · Retomar áudio|Audio engine suspended · resume audio|音频引擎已挂起 · 恢复音频|ऑडियो इंजन निलंबित है · ऑडियो फिर चलाएँ|Motor suspendido · reanudar audio|محرك الصوت معلّق · استئناف الصوت
Fonte temporariamente sem áudio|Source temporarily has no audio|来源暂时无音频|स्रोत में फ़िलहाल ऑडियो नहीं है|Fuente temporalmente sin audio|لا صوت في المصدر مؤقتًا
Captura persistente conectada|Persistent capture connected|持续捕获已连接|लगातार कैप्चर कनेक्ट है|Captura persistente conectada|الالتقاط المستمر متصل
Captura inativa|Capture inactive|捕获未开启|कैप्चर बंद है|Captura inactiva|الالتقاط غير نشط
Demo sintética|Synthetic demo|合成演示|कृत्रिम डेमो|Demo sintética|عرض بإشارة اصطناعية
Compartilhamento encerrado · selecione Áudio do PC / aba|Sharing ended · select Tab or computer audio|共享已结束 · 选择标签页或电脑音频|शेयरिंग समाप्त हुई · टैब या कंप्यूटर का ऑडियो चुनें|Compartición finalizada · elige Audio de pestaña o del ordenador|انتهت المشاركة · اختر صوت علامة تبويب أو الكمبيوتر
Fonte temporariamente sem fornecer áudio|The source is temporarily silent|来源暂时未提供音频|स्रोत फ़िलहाल ऑडियो नहीं दे रहा है|La fuente está temporalmente en silencio|المصدر لا يرسل صوتًا مؤقتًا
Faixa conectada|Track connected|音轨已连接|ट्रैक कनेक्ट है|Pista conectada|المسار متصل
sem sinal audível|no audible signal|无可听信号|सुनाई देने वाला सिग्नल नहीं है|sin señal audible|لا توجد إشارة مسموعة
recebendo sinal|receiving signal|正在接收信号|सिग्नल मिल रहा है|recibiendo señal|يجري استقبال إشارة
Arquivo terminou|File ended|文件播放结束|फ़ाइल चलना समाप्त हुआ|El archivo terminó|انتهى تشغيل الملف
Arquivo pausado|File paused|文件已暂停|फ़ाइल रुकी हुई है|Archivo en pausa|تشغيل الملف متوقف مؤقتًا
Arquivo em reprodução|File playing|正在播放文件|फ़ाइल चल रही है|Archivo en reproducción|الملف قيد التشغيل
Clique em Retomar áudio|Click Resume audio|点击恢复音频|ऑडियो फिर चलाएँ पर क्लिक करें|Pulsa Reanudar audio|اضغط استئناف الصوت
Página em segundo plano · desenho pode pausar|Page in background · rendering may pause|页面在后台 · 渲染可能暂停|पेज बैकग्राउंड में है · रेंडरिंग रुक सकती है|Página en segundo plano · el renderizado puede pausarse|الصفحة في الخلفية · قد يتوقف العرض مؤقتًا
running|running|正在运行|चल रहा है|en marcha|قيد التشغيل
suspended|suspended|已挂起|निलंबित|suspendido|معلّق
interrupted|interrupted|已中断|बाधित|interrumpido|منقطع
closed|closed|已关闭|बंद|cerrado|مغلق
inativo|inactive|未开启|बंद|inactivo|غير نشط
fonte sem áudio|source has no audio|来源无音频|स्रोत में ऑडियो नहीं है|fuente sin audio|المصدر بلا صوت
putsputs · conexão de áudio|putsputs · audio connection|putsputs · 音频连接|putsputs · ऑडियो कनेक्शन|putsputs · conexión de audio|putsputs · اتصال الصوت
putsputs / CONEXÃO DE ÁUDIO|putsputs / AUDIO CONNECTION|putsputs / 音频连接|putsputs / ऑडियो कनेक्शन|putsputs / CONEXIÓN DE AUDIO|putsputs / اتصال الصوت
Uma janela.|One window.|一个窗口。|एक विंडो।|Una ventana.|نافذة واحدة.
Uma conexão contínua.|One continuous connection.|持续连接。|एक लगातार कनेक्शन।|Una conexión continua.|اتصال مستمر.
Compartilhe o áudio de uma aba ou tela. Depois, deixe esta janela aberta enquanto explora o laboratório.|Share audio from a tab or screen. Leave this window open while you explore the lab.|共享标签页或屏幕的音频。探索实验室时，请保持此窗口打开。|टैब या स्क्रीन का ऑडियो साझा करें। लैब देखते समय इस विंडो को खुला रखें।|Comparte el audio de una pestaña o pantalla. Deja esta ventana abierta mientras exploras el laboratorio.|شارك صوت علامة تبويب أو شاشة. اترك هذه النافذة مفتوحة بينما تستكشف المختبر.
Retomar|Resume|继续|जारी रखें|Reanudar|استئناف
Parar|Stop|停止|रोकें|Detener|إيقاف
Aguardando compartilhamento.|Waiting for audio sharing.|正在等待共享音频。|ऑडियो साझा किए जाने की प्रतीक्षा है।|Esperando que se comparta el audio.|بانتظار مشاركة الصوت.
No seletor do navegador, ative a opção de compartilhar áudio. Recarregar a aba da animação preserva esta conexão; recarregar ou fechar esta janela encerra a captura.|In the browser picker, turn on audio sharing. Reloading the animation tab preserves this connection. Reload or close this window to end capture.|在浏览器的共享选择器中启用共享音频。刷新动画标签页可保留连接。刷新或关闭此窗口会结束捕获。|ब्राउज़र के चयन संवाद में ऑडियो शेयरिंग चालू करें। ऐनिमेशन टैब फिर लोड करने से कनेक्शन बना रहेगा। इस विंडो को फिर लोड या बंद करने पर कैप्चर समाप्त होगा।|En el selector del navegador, activa la opción de compartir audio. Recargar la pestaña de la animación mantiene la conexión. Recargar o cerrar esta ventana finaliza la captura.|فعّل مشاركة الصوت في نافذة اختيار المتصفح. يبقى الاتصال قائمًا عند تحديث علامة تبويب العرض، وينتهي الالتقاط عند تحديث هذه النافذة أو إغلاقها.
O áudio é analisado neste navegador. Não é gravado nem enviado para servidores.|Audio is analyzed in this browser. It is never recorded or sent to servers.|音频在此浏览器中分析，不会被录制或发送到服务器。|ऑडियो का विश्लेषण इसी ब्राउज़र में होता है। इसे रिकॉर्ड या सर्वर पर नहीं भेजा जाता।|El audio se analiza en este navegador. No se graba ni se envía a servidores.|يُحلَّل الصوت في هذا المتصفح. لا يُسجَّل ولا يُرسل إلى خوادم.
Selecione compartilhar áudio.|Select Share audio.|请选择共享音频。|ऑडियो साझा करें चुनें।|Selecciona Compartir audio.|اختر مشاركة الصوت.
“Cipher”, “Local Forecast” e “Dream Culture” — Kevin MacLeod (|“Cipher”, “Local Forecast” and “Dream Culture” — Kevin MacLeod (|《Cipher》《Local Forecast》和《Dream Culture》— Kevin MacLeod（|“Cipher”, “Local Forecast” और “Dream Culture” — Kevin MacLeod (|«Cipher», «Local Forecast» y «Dream Culture» — Kevin MacLeod (|«Cipher» و«Local Forecast» و«Dream Culture» — Kevin MacLeod (
{enabled} de {total} na sessão|{enabled} of {total} in session|已有 {enabled}/{total} 个加入会话|सत्र में {total} में से {enabled}|{enabled} de {total} en la sesión|{enabled} من {total} في الجلسة
Carregando {name}…|Loading {name}…|正在加载 {name}…|{name} लोड हो रहा है…|Cargando {name}…|جارٍ تحميل {name}…
Ver {name}|View {name}|查看 {name}|{name} देखें|Ver {name}|شاهد {name}
Incluir {name} na sessão|Include {name} in session|将 {name} 加入会话|सत्र में {name} शामिल करें|Incluir {name} en la sesión|أضف {name} إلى الجلسة
Favoritar {name}|Favorite {name}|收藏 {name}|{name} पसंदीदा में जोड़ें|Marcar {name} como favorito|أضف {name} إلى المفضلة
Não foi possível ler a biblioteca local: {detail}|Couldn't read the local library: {detail}|无法读取本地预设库：{detail}|लोकल लाइब्रेरी नहीं पढ़ी जा सकी: {detail}|No se pudo leer la biblioteca local: {detail}|تعذّرت قراءة المكتبة المحلية: {detail}
Salvo neste navegador: {name}|Saved in this browser: {name}|已保存在此浏览器：{name}|इसी ब्राउज़र में सहेजा गया: {name}|Guardado en este navegador: {name}|حُفظ في هذا المتصفح: {name}
Não foi salvo: {detail}|Couldn't save: {detail}|无法保存：{detail}|सहेजा नहीं जा सका: {detail}|No se pudo guardar: {detail}|تعذّر الحفظ: {detail}
Importação cancelada: {detail}|Import canceled: {detail}|导入已取消：{detail}|इम्पोर्ट रद्द हुआ: {detail}|Importación cancelada: {detail}|أُلغي الاستيراد: {detail}
Não foi possível carregar: {detail}|Couldn't load: {detail}|无法加载：{detail}|लोड नहीं हो सका: {detail}|No se pudo cargar: {detail}|تعذّر التحميل: {detail}
Não foi possível tocar: {detail}|Couldn't play: {detail}|无法播放：{detail}|चलाया नहीं जा सका: {detail}|No se pudo reproducir: {detail}|تعذّر التشغيل: {detail}
Não foi possível retomar: {detail}|Couldn't resume: {detail}|无法继续：{detail}|जारी नहीं हो सका: {detail}|No se pudo reanudar: {detail}|تعذّر الاستئناف: {detail}
Não foi possível retomar o motor: {detail}|Couldn't resume the audio engine: {detail}|无法恢复音频引擎：{detail}|ऑडियो इंजन फिर नहीं चल सका: {detail}|No se pudo reanudar el motor de audio: {detail}|تعذّر استئناف تشغيل محرك الصوت: {detail}
Não foi possível abrir tela cheia: {detail}|Couldn't open fullscreen: {detail}|无法进入全屏：{detail}|पूरी स्क्रीन नहीं खुल सकी: {detail}|No se pudo abrir la pantalla completa: {detail}|تعذّر الانتقال إلى ملء الشاشة: {detail}
Captura não iniciada: {detail}|Capture couldn't start: {detail}|无法开始捕获：{detail}|कैप्चर शुरू नहीं हुआ: {detail}|No se pudo iniciar la captura: {detail}|تعذّر بدء الالتقاط: {detail}
Erro ao aplicar {path} · consulte o editor|Couldn't apply {path} · see the editor|无法应用 {path} · 请查看编辑器|{path} लागू नहीं हुआ · संपादक देखें|No se pudo aplicar {path} · consulta el editor|تعذّر تطبيق {path} · راجع المحرر
{path} aplicado às {time}|{path} applied at {time}|已于 {time} 应用 {path}|{path} को {time} पर लागू किया गया|{path} aplicado a las {time}|طُبّق {path} في {time}
Preset: {path} · acompanhando alterações no WebStorm|Preset: {path} · watching for changes in WebStorm|预设：{path} · 监测 WebStorm 中的改动|प्रीसेट: {path} · WebStorm के बदलाव देखे जा रहे हैं|Preset: {path} · siguiendo cambios en WebStorm|الإعداد: {path} · تجري مراقبة التغييرات في WebStorm
{band}: {label}|{band}: {label}|{band}：{label}|{band}: {label}|{band}: {label}|{band}: {label}
Motor: {state}|Engine: {state}|引擎：{state}|इंजन: {state}|Motor: {state}|المحرك: {state}
Captura conectada · motor {state}|Capture connected · engine {state}|捕获已连接 · 引擎{state}|कैप्चर कनेक्ट है · इंजन {state}|Captura conectada · motor {state}|الالتقاط متصل · المحرك {state}
{source} · GRAVE {bass} · MÉDIO {mid} · AGUDO {treble} · RMS {rms} · {fps} FPS|{source} · BASS {bass} · MID {mid} · TREBLE {treble} · RMS {rms} · {fps} FPS|{source} · 低频 {bass} · 中频 {mid} · 高频 {treble} · RMS {rms} · {fps} FPS|{source} · बास {bass} · मिड {mid} · ट्रेबल {treble} · RMS {rms} · {fps} FPS|{source} · GRAVES {bass} · MEDIOS {mid} · AGUDOS {treble} · RMS {rms} · {fps} FPS|{source} · منخفض {bass} · متوسط {mid} · مرتفع {treble} · RMS {rms} · {fps} إطار/ث
LIVE|LIVE|实时|लाइव|EN DIRECTO|مباشر
PREVIEW|PREVIEW|预览|पूर्वावलोकन|VISTA PREVIA|معاينة
DEMO|DEMO|演示|डेमो|DEMO|تجريبي
REMOTE|REMOTE|远程|रिमोट|REMOTO|عن بُعد
NONE|NONE|无音频|ऑडियो नहीं|SIN AUDIO|لا يوجد صوت
`.trim();
  for (const row of supplemental.split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  for (const row of `
Pular|Skip|跳过|छोड़ें|Saltar|تخطي
Vários estilos!|Many styles!|多种风格！|कई शैलियाँ!|¡Muchos estilos!|أنماط متعددة!
Escolha um som!|Choose a sound!|选择音频！|कोई ऑडियो चुनें!|¡Elige un sonido!|اختر صوتًا!
Trocar estilo|Change style|切换风格|शैली बदलें|Cambiar estilo|غيّر النمط
Mandala|Mandala|曼陀罗|मंडल|Mandala|ماندالا
Ondas|Waves|波浪|लहरें|Ondas|أمواج
Terreno|Terrain|地形|भूभाग|Terreno|تضاريس
Partículas|Particles|粒子|कण|Partículas|جسيمات
Anéis|Rings|环|छल्ले|Anillos|حلقات
Nesta simulação, graves, médios e agudos alteram a forma, a cor e o movimento do visual.|In this simulation, bass, mids and treble change the visual’s shape, color and motion.|在此模拟中，低音、中音和高音改变画面的形状、颜色和运动。|इस उदाहरण में बास, मध्य स्वर और ऊँचे स्वर दृश्य का आकार, रंग और गति बदलते हैं।|En esta simulación, los graves, medios y agudos cambian la forma, el color y el movimiento del visual.|في هذه المحاكاة، تغيّر الترددات المنخفضة والمتوسطة والعالية شكل العرض ولونه وحركته.
Fósforo (Ignição)|Fósforo (Ignição)|Fósforo（点火）|फ़ॉस्फ़ोरो (प्रज्वलन)|Fósforo (Ignición)|فوسفورو (الاشتعال)
Trilha original do PutsPuts|Original PutsPuts soundtrack|PutsPuts 原创配乐|PutsPuts का मौलिक संगीत|Banda sonora original de PutsPuts|موسيقى PutsPuts الأصلية
Fósforo (Ignição), a faixa de abertura, foi composta por Gabriel Saraiva.|The opening track, Fósforo (Ignição), was composed by Gabriel Saraiva.|开场曲《Fósforo（点火）》由 Gabriel Saraiva 创作。|शुरुआती धुन फ़ॉस्फ़ोरो (प्रज्वलन) की रचना Gabriel Saraiva ने की।|Gabriel Saraiva compuso el tema de apertura, Fósforo (Ignición).|ألّف Gabriel Saraiva المقطوعة الافتتاحية «فوسفورو (الاشتعال)».
O nome da faixa abre a fonte quando há um link. A licença aparece abaixo.|When a track name is linked, it opens the source. The license is listed below.|有链接的曲名可打开来源，授权信息显示在下方。|लिंक वाले ट्रैक के नाम से उसका स्रोत खुलता है। लाइसेंस नीचे दिया गया है।|Cuando el título tiene enlace, abre la fuente. La licencia aparece debajo.|يفتح اسم المقطوعة مصدرها إذا كان مرتبطًا به، ويظهر الترخيص أدناه.
Abismo|Abyss|深渊|अथाह गहराई|Abismo|هاوية
Anéis de interferência|Interference rings|干涉环|व्यतिकरण वलय|Anillos de interferencia|حلقات التداخل
Apenas picos|Peaks only|仅峰值|सिर्फ़ शिखर|Solo picos|القمم فقط
Arco|Arc|弧线|चाप|Arco|قوس
Arcos de vitral|Stained-glass arches|彩绘玻璃拱门|रंगीन काँच के मेहराब|Arcos de vidriera|أقواس زجاج معشّق
Arrancada|Sprint|加速冲刺|तेज़ दौड़|Acelerón|اندفاع
Ataques|Transients|瞬态|आघात|Ataques|نبضات عابرة
Avenidas largas|Wide avenues|宽阔大道|चौड़े मार्ग|Avenidas amplias|جادات واسعة
Bancada analógica|Analog bench|模拟示波台|एनालॉग बेंच|Banco analógico|منضدة تناظرية
Barras em camadas|Layered bars|分层条形|परतदार बार|Barras en capas|أشرطة متعددة الطبقات
Calmo|Calm|平静|शांत|Calmo|هادئ
Canhões giratórios|Rotating spotlights|旋转聚光灯|घूमती स्पॉटलाइट|Focos giratorios|كشافات دوّارة
Cilindro de luz|Light cylinder|光柱|प्रकाश सिलेंडर|Cilindro de luz|أسطوانة ضوء
Cidade colorida|Colorful city|多彩城市|रंगीन शहर|Ciudad colorida|مدينة ملوّنة
Cidade neon|Neon city|霓虹城市|नीऑन शहर|Ciudad de neón|مدينة نيون
Contracorrentes|Countercurrents|逆向流|विपरीत धाराएँ|Contracorrientes|تيارات معاكسة
Contrafluxo|Counterflow|逆流|विपरीत प्रवाह|Contraflujo|تدفق عكسي
Contrarrotação|Counter-rotation|反向旋转|विपरीत घूर्णन|Contrarrotación|دوران معاكس
Cor por densidade|Color by density|按密度着色|घनत्व के अनुसार रंग|Color por densidad|لون حسب الكثافة
Cor por velocidade|Color by speed|按速度着色|गति के अनुसार रंग|Color por velocidad|لون حسب السرعة
Coroas gravadas|Etched crowns|蚀刻冠纹|उकेरे हुए मुकुट|Coronas grabadas|تيجان محفورة
Corrente fluida|Fluid current|流动水纹|तरल धारा|Corriente fluida|تيار انسيابي
Cotelê|Corduroy|灯芯绒|कॉर्डरॉय|Pana|مخمل مضلّع
Curvas de nível|Contour lines|等高线|समोच्च रेखाएँ|Curvas de nivel|خطوط كنتورية
Céu estelar|Starry sky|星空|तारों भरा आकाश|Cielo estrellado|سماء مرصّعة بالنجوم
Denso|Dense|密集|घना|Denso|كثيف
Deriva|Drift|漂移|बहाव|Deriva|انجراف
Deriva musical|Musical drift|随音乐漂移|संगीतमय बहाव|Deriva musical|انجراف موسيقي
Disco|Disk|圆盘|चक्र|Disco|قرص
Dois canais|Two channels|双声道|दो चैनल|Dos canales|قناتان
Dois giros|Two turns|双旋|दो घुमाव|Dos giros|دورتان
Duas bandas|Two bands|两个频段|दो बैंड|Dos bandas|نطاقان
Espelho CRT|CRT mirror|CRT 镜像|सीआरटी दर्पण|Espejo CRT|مرآة CRT
Espiral dupla|Double spiral|双螺旋|दोहरा सर्पिल|Espiral doble|لولب مزدوج
Estéreo vertical|Vertical stereo|垂直立体声|लंबवत स्टीरियो|Estéreo vertical|ستيريو عمودي
Facetas coloridas|Colored facets|彩色切面|रंगीन फलक|Facetas de colores|أوجه ملوّنة
Fagulhas|Sparks|火花|चिंगारियाँ|Chispas|شرر
Feixes alternados|Alternating beams|交替光束|बारी-बारी से आती किरणें|Haces alternos|حزم ضوئية متناوبة
Fitas translúcidas|Translucent ribbons|半透明飘带|अर्धपारदर्शी फ़ीते|Cintas translúcidas|شرائط شبه شفافة
Fluxo inverso|Reverse flow|反向流动|उलटा प्रवाह|Flujo inverso|تدفق عكسي
Fogo|Fire|火焰|आग|Fuego|النار
Fogo volumétrico|Volumetric fire|立体火焰|त्रिआयामी आग|Fuego volumétrico|نار مجسمة
Braseiro|Brazier|火盆|अँगीठी|Brasero|مجمرة
Braseiro experimental|Experimental brazier|实验火盆|प्रायोगिक अँगीठी|Brasero experimental|مجمرة تجريبية
Escolha entre chamas volumétricas, fogo em pixels, vórtices e dois braseiros. Os graves alimentam o fogo.|Choose volumetric flames, pixel fire, vortices or two braziers. Bass feeds the fire.|可选择立体火焰、像素火焰、涡流或两种火盆。低音助燃。|त्रिआयामी लपटें, पिक्सेल की आग, भँवर या दो अँगीठियों में से चुनें। बास आग को तेज़ करता है।|Elige entre llamas volumétricas, fuego en píxeles, vórtices y dos braseros. Los graves alimentan el fuego.|اختر بين لهب مجسم ونار بكسلية ودوامات ومجمرتين. تغذّي الترددات المنخفضة النار.
Fogo em pixels|Pixel fire|像素火焰|पिक्सेल की आग|Fuego en píxeles|نار بكسلية
Fogo frio|Cold fire|冷色火焰|ठंडी आग|Fuego frío|نار باردة
Fogo quente|Hot fire|暖色火焰|गर्म आग|Fuego caliente|نار حارّة
Fonte única|Single source|单一波源|एक स्रोत|Fuente única|مصدر واحد
Fumaça difusa|Diffuse smoke|弥散烟雾|फैला हुआ धुआँ|Humo difuso|دخان منتشر
Fundo caleidoscópico|Kaleidoscopic background|万花筒背景|कैलिडोस्कोप पृष्ठभूमि|Fondo caleidoscópico|خلفية كالمشكال
Fundo de safira|Sapphire background|蓝宝石背景|नीलम पृष्ठभूमि|Fondo de zafiro|خلفية ياقوتية زرقاء
Fundo em espiral|Spiral background|螺旋背景|सर्पिल पृष्ठभूमि|Fondo en espiral|خلفية لولبية
Fundo espectral|Spectrum background|频谱背景|स्पेक्ट्रम पृष्ठभूमि|Fondo espectral|خلفية طيفية
Fundo grave|Bass background|低音背景|बास पृष्ठभूमि|Fondo de graves|خلفية للترددات المنخفضة
Galáxias|Galaxies|星系|आकाशगंगाएँ|Galaxias|مجرّات
Girando|Spinning|旋转|घूर्णन|Giratorio|دوّار
Giro Perlin|Perlin rotation|Perlin 噪声旋转|पर्लिन घूर्णन|Giro Perlin|دوران بيرلن
Gravura|Etching|蚀刻纹|नक्काशी|Grabado|حفر
Gravura de órbita|Orbit etching|轨道蚀刻|कक्षा की नक्काशी|Grabado orbital|نقش مداري
Hexágono|Hexagon|六边形|षट्भुज|Hexágono|سداسي
Hexágonos|Hexagons|六边形组|षट्भुजों का समूह|Hexágonos|أشكال سداسية
Histórico curto|Short history|短时轨迹|छोटा इतिहास|Historial corto|سجل قصير
Horizonte infinito|Infinite horizon|无限地平线|अनंत क्षितिज|Horizonte infinito|أفق لانهائي
Intensa|Intense|强烈|तीव्र|Intensa|حادّة
Intenso|Intense|强烈|तीव्र|Intenso|حادّ
Janela longa|Long sweep|长时基|लंबी स्वीप|Barrido largo|مسح طويل
Jardins gêmeos|Twin gardens|双生花园|जुड़वाँ बगीचे|Jardines gemelos|حديقتان توأمان
Lago calmo|Still lake|静湖|शांत झील|Lago tranquilo|بحيرة ساكنة
Largo|Wide|宽幅|चौड़ा|Ancho|عريض
Laços de veludo|Velvet loops|丝绒环|मखमली छल्ले|Lazos de terciopelo|حلقات مخملية
Leques|Fans|扇形|पंखे|Abanicos|مراوح
Ampulheta|Hourglass|沙漏|रेतघड़ी|Reloj de arena|ساعة رملية
Limpa|Clean|简洁|साफ़|Limpia|صافية
Mar de laser|Laser sea|激光之海|लेज़र सागर|Mar de láser|بحر الليزر
Luz baixa|Low light|微光|मद्धम रोशनी|Luz tenue|إضاءة خافتة
Luzes internas|Interior lights|内侧灯光|भीतरी रोशनियाँ|Luces interiores|أضواء داخلية
Lóbulos fixos|Fixed lobes|固定瓣数|स्थिर खंड|Lóbulos fijos|فصوص ثابتة
Lóbulos variáveis|Variable lobes|可变瓣数|बदलते खंड|Lóbulos variables|فصوص متغيّرة
Macro|Macro|微距|मैक्रो|Macro|تصوير مقرّب
Marcha constante|Steady pace|匀速|स्थिर चाल|Marcha constante|وتيرة ثابتة
Marcha à ré|Reverse|倒退|उलटी चाल|Marcha atrás|رجوع إلى الخلف
Maré ampla|Wide tide|宽阔潮汐|विस्तृत ज्वार|Marea amplia|مدّ واسع
Mel espesso|Thick honey|浓稠蜂蜜|गाढ़ा शहद|Miel espesa|عسل كثيف
Mergulho|Dive|俯冲|गोता|Inmersión|غوص
Monitor de fase|Phase monitor|相位监视器|फ़ेज़ मॉनिटर|Monitor de fase|مراقب الطور
Névoa densa|Dense fog|浓雾|घना कोहरा|Niebla densa|ضباب كثيف
Núcleo hexagonal|Hexagonal core|六边形核心|षट्भुजी केंद्र|Núcleo hexagonal|نواة سداسية
Núcleo triangular|Triangular core|三角形核心|त्रिभुजी केंद्र|Núcleo triangular|نواة مثلثة
Ondas estacionárias|Standing waves|驻波|स्थिर तरंगें|Ondas estacionarias|موجات واقفة
Osciloscópio radial|Radial oscilloscope|径向示波器|रेडियल ऑसिलोस्कोप|Osciloscopio radial|راسم ذبذبات شعاعي
Para dentro|Inward|向内|अंदर की ओर|Hacia dentro|إلى الداخل
Parede ondulada|Wavy wall|波浪墙|लहरदार दीवार|Pared ondulada|جدار متموّج
Patrulha|Patrol|巡航|गश्त|Patrulla|دورية
Pentágono|Pentagon|五边形|पंचभुज|Pentágono|خماسي
Perspectiva|Perspective|透视|परिप्रेक्ष्य|Perspectiva|منظور
Poente refletido|Reflected sunset|落日倒影|सूर्यास्त का प्रतिबिंब|Ocaso reflejado|غروب منعكس
Pontas luminosas|Glowing tips|发光尖端|चमकते सिरे|Puntas luminosas|أطراف مضيئة
Prisma torcido|Twisted prism|扭转棱镜|मुड़ा हुआ प्रिज़्म|Prisma retorcido|موشور ملتفّ
Profunda|Deep|深邃|गहरी|Profunda|عميقة
Pulso de luz|Light pulse|光脉冲|प्रकाश स्पंदन|Pulso de luz|نبضة ضوء
Pétalas torcidas|Twisted petals|扭曲花瓣|मुड़ी हुई पंखुड़ियाँ|Pétalos retorcidos|بتلات ملتفّة
Quadrado|Square|正方形|वर्ग|Cuadrado|مربّع
Queda diagonal|Diagonal fall|斜向下落|तिरछी गिरावट|Caída diagonal|سقوط مائل
Queda livre|Free fall|自由落体|मुक्त पतन|Caída libre|سقوط حرّ
Rastro difuso|Soft trail|柔和拖尾|धुँधली लकीर|Estela difusa|أثر ضبابي
Rastro persistente|Persistent trail|持久拖尾|टिकी रहने वाली लकीर|Estela persistente|أثر باقٍ
Rastro torcido|Twisted trail|扭曲拖尾|मुड़ी हुई लकीर|Estela retorcida|أثر ملتفّ
Rastros curtos|Short trails|短拖尾|छोटी लकीरें|Estelas cortas|آثار قصيرة
Rastros longos|Long trails|长拖尾|लंबी लकीरें|Estelas largas|آثار طويلة
Raízes grossas|Thick roots|粗根|मोटी जड़ें|Raíces gruesas|جذور سميكة
Recuo|Pullback|拉远|पीछे हटना|Retroceso|ابتعاد
Redemoinhos|Eddies|涡旋|भँवर|Remolinos|دوّامات
Reflexo fosco|Matte reflection|哑光倒影|मैट प्रतिबिंब|Reflejo mate|انعكاس مطفأ
Reflexo interno|Inner reflection|内部反射|भीतरी प्रतिबिंब|Reflejo interno|انعكاس داخلي
Reflexão invertida|Inverted reflection|反转倒影|उलटा प्रतिबिंब|Reflejo invertido|انعكاس مقلوب
Riscos serrilhados|Jagged streaks|锯齿划痕|दाँतेदार लकीरें|Trazos dentados|خطوط مسنّنة
Rosácea|Rosette|玫瑰纹|रोज़ेट|Roseta|زخرفة وردية
Rápida|Fast|快速|तेज़|Rápida|سريعة
Seguir a abertura|Follow the opening|跟随开口|छिद्र का अनुसरण|Seguir la abertura|تتبّع الفتحة
Seis bandas|Six bands|六个频段|छह बैंड|Seis bandas|ستة نطاقات
Seis lóbulos|Six lobes|六瓣叶形|छह खंड|Seis lóbulos|ستة فصوص
Seis pétalas|Six petals|六片花瓣|छह पंखुड़ियाँ|Seis pétalos|ست بتلات
Senoides|Sine waves|正弦波|साइन तरंगें|Senoides|موجات جيبية
Simetria fluida|Fluid symmetry|流动对称|तरल सममिति|Simetría fluida|تماثل انسيابي
Torcido|Twisted|扭曲|मुड़ा हुआ|Retorcido|ملتفّ
Fractal · Mergulho de Mandelbrot|Fractal · Mandelbrot dive|分形 · 曼德勃罗潜行|फ्रैक्टल · मैंडलब्रॉट में गोता|Fractal · Inmersión en Mandelbrot|فراكتل · الغوص في ماندلبروت
Espiral de camadas de Mandelbrot. A energia acelera o mergulho e os graves engrossam as bordas e balançam a câmera.|A spiral of Mandelbrot layers. Energy speeds up the dive while bass thickens edges and rocks the camera.|多层曼德勃罗螺旋。能量加快下潜，低音使边缘变粗、镜头摇摆。|मैंडलब्रॉट परतों का सर्पिल। ऊर्जा गोते को तेज़ करती है और बास किनारों को मोटा करके कैमरा हिलाता है।|Espiral de capas de Mandelbrot. La energía acelera la inmersión y los graves engrosan los bordes y balancean la cámara.|دوامة من طبقات ماندلبروت. تسرّع الطاقة الغوص وتزيد الترددات المنخفضة سمك الحواف وتهز الكاميرا.
Distância|Spacing|间距|अंतराल|Distancia|المسافة
Orientação|Orientation|方向|दिशा|Orientación|الاتجاه
Torção|Twist|扭转|मरोड़|Torsión|التواء
Torção cruzada|Cross twist|交叉扭转|आड़ी मरोड़|Torsión cruzada|التواء متقاطع
Torção dupla|Double twist|双重扭转|दोहरी मरोड़|Torsión doble|التواء مزدوج
Trama cruzada|Crossweave|交叉织纹|तिरछी बुनाई|Trama cruzada|نسيج متقاطع
Trança|Braid|编织|चोटी|Trenza|ضفيرة
Triângulo|Triangle|三角形|त्रिभुज|Triángulo|مثلث
Três bandas|Three bands|三个频段|तीन बैंड|Tres bandas|ثلاثة نطاقات
Turbulento|Turbulent|湍流|अशांत|Turbulento|مضطرب
Vento|Wind|风|हवा|Viento|رياح
Estação|Season|季节|ऋतु|Estación|الفصل
Copa cheia|Full canopy|枝叶繁茂|घनी पत्तियाँ|Copa frondosa|تاج كثيف الأوراق
Sem folhas|Leafless|无叶|बिना पत्तियों के|Sin hojas|بلا أوراق
Escolha entre a copa cheia e os galhos sem folhas.|Choose between a full canopy and bare branches.|选择繁茂的树冠或光秃的枝条。|घनी पत्तियों और नंगी शाखाओं में से चुनें।|Elige entre una copa frondosa y ramas sin hojas.|اختر بين تاج كثيف الأوراق وأغصان عارية.
Vidro em espiral|Spiral glass|螺旋玻璃|सर्पिल काँच|Vidrio en espiral|زجاج لولبي
Voo inverso|Reverse flight|反向飞行|उलटी उड़ान|Vuelo inverso|طيران عكسي
Vórtices de ar|Air vortices|空气涡旋|हवा के भँवर|Vórtices de aire|دوّامات هوائية
Wireframe|Wireframe|线框|वायरफ़्रेम|Malla de alambre|إطار سلكي
Zoom respirado|Breathing zoom|呼吸缩放|साँस जैसा ज़ूम|Zoom acompasado|تقريب بإيقاع التنفّس
Âmbar e violeta|Amber and violet|琥珀与紫罗兰|अंबर और बैंगनी|Ámbar y violeta|كهرماني وبنفسجي
8-bit · keygen|8-bit · keygen|8 位 · 注册机风格|8-बिट · कीजेन|8 bits · keygen|٨ بت · كيجن
Bossa nova|Bossa nova|波萨诺瓦|बोसा नोवा|Bossa nova|بوسا نوفا
Twinkle Twinkle Little Star|Twinkle Twinkle Little Star|一闪一闪小星星|टिमटिम नन्हा तारा|Estrellita, ¿dónde estás?|تلألئي يا نجمة صغيرة
Galeria bioluminescente|Bioluminescent gallery|生物荧光长廊|जैवदीप्त गलियारा|Galería bioluminiscente|رواق مضيء حيويًا
Planta em néon|Neon blueprint|霓虹蓝图|नीऑन नक्शा|Plano de neón|مخطط نيون
Cristais espelhados|Mirrored crystals|镜像水晶|दर्पण जैसे क्रिस्टल|Cristales en espejo|بلورات متناظرة
Âmbar luminoso|Glowing amber|发光琥珀|दमकता अंबर|Ámbar luminoso|كهرمان متوهّج
Cúpula de luz|Dome of light|光穹|प्रकाश का गुंबद|Cúpula de luz|قبة الضوء
Túnel de grade|Grid tunnel|网格隧道|ग्रिड सुरंग|Túnel de rejilla|نفق شبكي
Delta refletido|Reflected delta|三角洲倒影|डेल्टा का प्रतिबिंब|Delta reflejado|دلتا منعكسة
Circuito âmbar|Amber circuit|琥珀色电路|अंबरी परिपथ|Circuito ámbar|دائرة كهرمانية
Campo estelar|Star field|星野|तारों का क्षेत्र|Campo estelar|حقل نجمي
Rastros transversais|Crosswise trails|横向拖尾|आड़ी लकीरें|Estelas transversales|آثار عرضية
Cascata vertical|Vertical cascade|垂直瀑布|खड़ी जलधारा|Cascada vertical|شلال عمودي
Quatro espelhos|Four mirrors|四面镜|चार दर्पण|Cuatro espejos|أربع مرايا
Ondas cruzadas|Crossing waves|交错波纹|एक-दूसरे को काटती तरंगें|Ondas cruzadas|موجات متقاطعة
Anéis quadrados|Square rings|方环|चौकोर वलय|Anillos cuadrados|حلقات مربّعة
Losangos de fósforo|Phosphor diamonds|荧光菱形|फ़ॉस्फ़र के समचतुर्भुज|Rombos de fósforo|معيّنات فسفورية
Órbitas gêmeas|Twin orbits|双轨道|जुड़वाँ कक्षाएँ|Órbitas gemelas|مداران توأمان
Espelhos fixos|Fixed mirrors|固定镜面|स्थिर दर्पण|Espejos fijos|مرايا ثابتة
Pétalas fixas|Fixed petals|固定花瓣|स्थिर पंखुड़ियाँ|Pétalos fijos|بتلات ثابتة
Laço de cinco pontas|Five-point loop|五角环|पाँच सिरों वाला लूप|Lazo de cinco puntas|حلقة خماسية الرؤوس
Espirais opostas|Counter-rotating spirals|反向旋转的螺旋|विपरीत दिशा में घूमते सर्पिल|Espirales en sentidos opuestos|لوالب تدور في اتجاهين متعاكسين
Eco curto|Short echo|短回声|छोटी गूँज|Eco corto|صدى قصير
Graves no alto|Bass at the top|低音在上|ऊपर बास|Graves arriba|الترددات المنخفضة في الأعلى
Ponto cheio|Solid stitch|实心针脚|भरी सिलाई|Puntada sólida|غرزة مصمتة
Ataques em fio|Threaded transients|丝线瞬态|धागों जैसे आघात|Ataques en hilo|نبضات على هيئة خيوط
Halo gravado|Etched halo|蚀刻光环|उकेरा हुआ प्रभामंडल|Halo grabado|هالة محفورة
Nuvem suave|Soft cloud|柔和星云|मुलायम बादल|Nube suave|سحابة ناعمة
Nuvem filamentar|Filament cloud|丝状星云|रेशेदार बादल|Nube filamentosa|سحابة خيطية
Núcleo suave|Soft core|柔和核心|मुलायम केंद्र|Núcleo suave|نواة ناعمة
Todos os direitos reservados|All rights reserved|保留所有权利|सर्वाधिकार सुरक्षित|Todos los derechos reservados|جميع الحقوق محفوظة
Próximo|Next|下一步|अगला|Siguiente|التالي
Começar|Start|开始|शुरू करें|Empezar|ابدأ
Entendi|Got it|明白了|समझ गया|Entendido|فهمت
Começar tutorial|Start tutorial|开始教程|ट्यूटोरियल शुरू करें|Iniciar tutorial|ابدأ الشرح
Toque para tentar de novo|Tap to retry|点按重试|फिर कोशिश करने के लिए टैप करें|Toca para reintentar|اضغط للمحاولة مجددًا
Use as setas para trocar de visual|Use the arrows to switch visuals|用箭头切换视觉效果|दृश्य बदलने के लिए तीरों का इस्तेमाल करें|Usa las flechas para cambiar de visual|استخدم الأسهم لتغيير المشهد
Toque no nome da faixa|Tap the track name|点按曲名|गाने के नाम पर टैप करें|Toca el nombre de la pista|اضغط على اسم المقطع
Experimente com seu som|Try your own audio|试试自己的音频|अपना ऑडियो आज़माएँ|Prueba tu propio audio|جرّب صوتك الخاص
É isso!|That’s it!|就是这样！|बस इतना ही!|¡Eso es todo!|هذا كل شيء!
Wow, me conta mais|Wow, tell me more|哇，告诉我更多|वाह, और बताओ|Guau, cuéntame más|رائع، أخبرني المزيد
Agora é com você|Now it’s your turn|现在轮到你了|अब आपकी बारी है|Ahora te toca a ti|والآن دورك
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  function resolveLanguage(value) {
    if (typeof value !== 'string') return undefined;
    const primary = value.toLowerCase().split(/[-_]/, 1)[0];
    if (primary === 'pt') return 'pt-BR';
    if (primary === 'zh') return 'zh-CN';
    return languageColumns.includes(primary) ? primary : undefined;
  }

  const languageKey='putsputs-language';
  const languageSelect=document.getElementById?.('language-select');
  let preferredLanguage;
  try { preferredLanguage=resolveLanguage(localStorage.getItem(languageKey)); } catch {}
  if(languageSelect){
    const names={'pt-BR':'Português (Brasil)',en:'English',es:'Español','zh-CN':'简体中文',hi:'हिन्दी',ar:'العربية'};
    for(const [code,name] of Object.entries(names)){
      const option=new Option(name,code);
      option.lang=code;
      option.dir='auto';
      option.setAttribute('data-i18n-ignore','');
      languageSelect.add(option);
    }
    languageSelect.value=preferredLanguage||'';
    languageSelect.addEventListener('change',()=>{
      preferredLanguage=resolveLanguage(languageSelect.value);
      try {
        if(preferredLanguage)localStorage.setItem(languageKey,preferredLanguage);
        else localStorage.removeItem(languageKey);
      } catch {}
      refreshLanguage();
    });
  }

  function detectLanguage() {
    if(preferredLanguage)return preferredLanguage;
    const browserLanguages = [...(navigator.languages || []), navigator.language];
    return browserLanguages.map(resolveLanguage).find(Boolean) ?? 'en';
  }

  let activeLanguage=detectLanguage();

  const introHeadlines = {
    'pt-BR': ['Olha o ', 'som.', ''],
    en: ['Watch your music ', 'play.', ''],
    'zh-CN': ['看见你的', '音乐。', ''],
    hi: ['देखिए, आपका संगीत कैसे ', 'जीवंत', ' होता है।'],
    es: ['Mira cómo ', 'cobra vida', ' tu música.'],
    ar: ['شاهد موسيقاك وهي ', 'تنبض بالحياة.', '']
  };

  function introHeadline() {
    const [before, emphasis, after] = introHeadlines[activeLanguage];
    return {before, emphasis, after, label: before + emphasis + after};
  }

  // The order of the opening lines varies by language.
  const introQuestions = {
    'pt-BR': [
      ['Você consegue','ouvir','sua música!'],
      ['Você consegue','sentir','sua música!'],
      ['Você já','viu','sua música?']
    ],
    en: [
      ['You can','hear','your music!'],
      ['You can','feel','your music!'],
      ['Have you ever','seen','your music?']
    ],
    'zh-CN': [
      ['你能','听见','自己的音乐！'],
      ['你能','感受到','自己的音乐！'],
      ['你曾','看见过','自己的音乐吗？']
    ],
    hi: [
      ['आप अपना संगीत','सुन','सकते हैं!'],
      ['आप अपना संगीत','महसूस कर','सकते हैं!'],
      ['क्या आप अपने संगीत को','देख','सकते हैं?']
    ],
    es: [
      ['¡Puedes','oír','tu música!'],
      ['¡Puedes','sentir','tu música!'],
      ['¿Alguna vez has','visto','tu música?']
    ],
    ar: [
      ['يمكنك أن','تسمع','موسيقاك!'],
      ['يمكنك أن','تشعر','بموسيقاك!'],
      ['هل سبق لك','أن رأيت','موسيقاك؟']
    ]
  };

  function introQuestion(index) {
    const [before, verb, after] = introQuestions[activeLanguage][index];
    return {before, verb, after, label: [before, verb, after].join(activeLanguage === 'zh-CN' ? '' : ' ')};
  }

  function t(source, values = {}) {
    if (typeof source !== 'string') return source;
    const column = languageColumns.indexOf(activeLanguage);
    const translated = messages.get(source)?.[column] ?? source;
    return translated.replace(/\{(\w+)\}/g, (match, key) => values[key] ?? match);
  }

  const dynamicText = [
    ['enabled-count', /^(\d+) de (\d+) na sessão$/, '{enabled} de {total} na sessão', ['enabled', 'total']],
    ['local-preset-status', /^Presets carregados e salvos neste navegador: (\d+)\.$/, 'Presets carregados e salvos neste navegador: {count}.', ['count']],
    ['local-preset-status', /^Salvo neste navegador: (.+)$/s, 'Salvo neste navegador: {name}', ['name']],
    ['preset-description', /^Carregando (.+)…$/s, 'Carregando {name}…', ['name']],
    ['script-status', /^Erro ao aplicar (.+) · consulte o editor$/, 'Erro ao aplicar {path} · consulte o editor', ['path']],
    ['script-status', /^(.+) aplicado às (.+)$/, '{path} aplicado às {time}', ['path', 'time']],
    ['script-status', /^Preset: (.+) · acompanhando alterações no WebStorm$/, 'Preset: {path} · acompanhando alterações no WebStorm', ['path']],
    ['meters', /^(\w+) · GRAVE (\S+) · MÉDIO (\S+) · AGUDO (\S+) · RMS (\S+)$/, '{source} · GRAVE {bass} · MÉDIO {mid} · AGUDO {treble} · RMS {rms}', ['source', 'bass', 'mid', 'treble', 'rms']],
    ['meters', /^(\w+) · GRAVE (\S+) · MÉDIO (\S+) · AGUDO (\S+) · RMS (\S+) · (\d+) FPS$/, '{source} · GRAVE {bass} · MÉDIO {mid} · AGUDO {treble} · RMS {rms} · {fps} FPS', ['source', 'bass', 'mid', 'treble', 'rms', 'fps']]
  ];

  const errorPrefixes = [
    'Não foi possível ler a biblioteca local',
    'Não foi salvo',
    'Importação cancelada',
    'Não foi possível carregar',
    'Não foi possível tocar',
    'Não foi possível retomar',
    'Não foi possível retomar o motor',
    'Não foi possível abrir tela cheia',
    'Captura não iniciada'
  ];

  function translateDiagnostic(source) {
    return source.split(' · ').map(part => {
      if (messages.has(part)) return t(part);
      if (part.startsWith('Motor: ')) return t('Motor: {state}', { state: t(part.slice(7)) });
      if (part.startsWith('motor ')) return t('Captura conectada · motor {state}', { state: t(part.slice(6)) });
      return part;
    }).join(' · ');
  }

  // Only translate diagnostics authored here. Preserve raw compiler output and user code.
  function editorDiagnostic(detail) {
    const invalid = /^(Intervalo inválido em|Opções inválidas em) (\w+)$/.exec(detail);
    if (invalid) return t(invalid[1] + ' {name}', {name: invalid[2]});
    return t(detail);
  }

  function translate(source, element, attribute) {
    if (activeLanguage === 'pt-BR') return source;
    const id = element.id;
    if (attribute === 'aria-label') {
      if (element.closest('.preset-card')) {
        const include = /^Incluir (.+) na sessão$/s.exec(source);
        if (include) return t('Incluir {name} na sessão', { name: t(include[1]) });
        for (const verb of ['Ver', 'Favoritar']) {
          if (source.startsWith(verb + ' ')) return t(verb + ' {name}', { name: t(source.slice(verb.length + 1)) });
        }
      }
      if (element.closest('.group-row')) {
        const band = /^(.+): (.+)$/.exec(source);
        if (band) return t('{band}: {label}', { band: band[1], label: t(band[2]) });
      }
    }

    if (messages.has(source)) return t(source);
    if (/^(MilkDrop clássico|Fractais MilkDrop|Geometria das ondas|Cópia local) · /.test(source)) {
      return source.split(' · ').map(part => t(part)).join(' · ');
    }
    const localName = /^Preset local: (.+)$/.exec(source);
    if (localName) return t('Preset local: {name}', {name: localName[1]});
    if (attribute) return source;
    const playlist = /^(\d+) músicas · reprodução em sequência$/.exec(source);
    if (playlist) return t('{count} músicas · reprodução em sequência', {count: playlist[1]});
    if (id === 'milkdrop-archive-status' && source.startsWith('Não foi possível abrir o acervo: ')) {
      return t('Não foi possível abrir o acervo') + ': ' + t(source.split(': ').slice(1).join(': '));
    }

    if (id === 'capture-health') return translateDiagnostic(source);
    if (id === 'state' && source.startsWith('Captura conectada · motor ')) {
      return translateDiagnostic(source.replace('Captura conectada · ', ''));
    }
    if (id === 'error') return editorDiagnostic(source);
    if (element.matches('pre')) return source.split('\n').map(line => t(line)).join('\n');

    for (const [target, parse, template, parameters] of dynamicText) {
      if (target !== id) continue;
      const match = parse.exec(source);
      if (!match) continue;
      const values = Object.fromEntries(parameters.map((key, index) => [key, match[index + 1]]));
      if (id === 'meters') values.source = t(values.source);
      return t(template, values);
    }
    if (['status', 'stage-alert', 'milkdrop-status', 'audio-list-status', 'local-preset-status', 'preset-description', 'state'].includes(id)) {
      for (const prefix of errorPrefixes) {
        if (source.startsWith(prefix + ': ')) {
          const detail = source.slice(prefix.length + 2);
          const oversizedFile = /^Arquivo maior que 5 MB: (.+)$/s.exec(detail);
          return t(prefix + ': {detail}', {
            detail: oversizedFile ? t('Arquivo maior que 5 MB: {name}', {name: oversizedFile[1]}) : prefix === 'Não foi possível tocar' ? detail : editorDiagnostic(detail)
          });
        }
      }
    }
    return source;
  }

  // First-visit experience and the live labels inside the introductory shader.
  for (const row of `
Graves|Bass|低音|बास|Graves|جهير
Médios|Mids|中音|मध्य स्वर|Medios|متوسط
Agudos|Treble|高音|ऊँचे स्वर|Agudos|حاد
Graves à esquerda, médios no centro, agudos à direita. A altura acompanha a intensidade do som.|Bass on the left, mids in the center, treble on the right. Height follows sound intensity.|左侧是低音，中间是中音，右侧是高音。高度随声音强度变化。|बाईं ओर बास, बीच में मध्य स्वर और दाईं ओर ऊँचे स्वर। ऊँचाई ध्वनि की तीव्रता दिखाती है।|Graves a la izquierda, medios en el centro y agudos a la derecha. La altura sigue la intensidad del sonido.|الجهير يسارًا والمتوسط في الوسط والحاد يمينًا. يتبع الارتفاع شدة الصوت.
Veja o som · primeira escuta|See the sound · first listen|看见声音 · 初次聆听|ध्वनि देखें · पहली बार सुनें|Mira el sonido · primera escucha|شاهد الصوت · الاستماع الأول
Uma linha de luz revela a música: graves à esquerda, agudos à direita; a altura acompanha a intensidade.|A line of light reveals the music: bass on the left, treble on the right, and height follows intensity.|一条光线勾勒出音乐：左边是低音，右边是高音，高度随强度变化。|प्रकाश की रेखा संगीत दिखाती है: बाईं ओर बास, दाईं ओर ऊँचे स्वर, और ऊँचाई ध्वनि की तीव्रता के साथ बदलती है।|Una línea de luz revela la música: graves a la izquierda, agudos a la derecha y la altura sigue la intensidad.|يكشف خط من الضوء عن الموسيقى: الترددات المنخفضة يسارًا والعالية يمينًا، والارتفاع يتبع الشدة.
Composição original · síntese digital|Original composition · digital synthesis|原创作品 · 数字合成|मौलिक रचना · डिजिटल संश्लेषण|Composición original · síntesis digital|تأليف أصلي · توليف رقمي
Conheça o putsputs|Discover putsputs|认识 putsputs|putsputs को जानें|Descubre putsputs|اكتشف putsputs
Como isso soa?|What does this sound like?|这听起来是什么样？|यह सुनने में कैसा लगता है?|¿Cómo suena esto?|كيف يبدو هذا الصوت؟
Toque para ouvir|Tap to listen|点按开始聆听|सुनने के लिए टैप करें|Toca para escuchar|اضغط للاستماع
Veja sua música ganhar forma.|Watch your music take shape.|看音乐化为形状。|अपने संगीत को आकार लेते देखें।|Mira cómo tu música toma forma.|شاهد موسيقاك تتخذ شكلًا.
A posição revela a frequência. A altura acompanha a intensidade.|Position reveals frequency. Height follows intensity.|位置展现频率，高度跟随强度。|स्थान आवृत्ति दिखाता है। ऊँचाई तीव्रता दिखाती है।|La posición revela la frecuencia. La altura sigue la intensidad.|يكشف الموضع التردد. ويتبع الارتفاع الشدة.
Troque a música|Change the music|更换音乐|संगीत बदलें|Cambia la música|غيّر الموسيقى
Experimente outra música de exemplo. O desenho acompanha o que você ouve.|Try another sample track. The shapes follow what you hear.|尝试另一首示例音乐，画面会跟随你听到的声音。|दूसरा उदाहरण संगीत आज़माएँ। आकृतियाँ आपके सुने हुए संगीत का साथ देती हैं।|Prueba otra canción de ejemplo. El dibujo sigue lo que escuchas.|جرّب مقطعًا تجريبيًا آخر. تتبع الأشكال ما تسمعه.
Troque o visual|Change the visual|更换视觉效果|दृश्य बदलें|Cambia el visual|غيّر العرض البصري
A mesma música pode ganhar muitas formas. Explore os visuais.|The same music can take many shapes. Explore the visuals.|同一首音乐可以呈现多种形态。探索不同的视觉效果。|एक ही संगीत कई रूप ले सकता है। दृश्यों को एक्सप्लोर करें।|La misma música puede tomar muchas formas. Explora los visuales.|يمكن للموسيقى نفسها أن تتخذ أشكالًا كثيرة. استكشف العروض البصرية.
Agora, o seu som|Now, your sound|现在，试试你的声音|अब, आपका संगीत|Ahora, tu sonido|والآن، صوتك
Abra uma música sua ou compartilhe o áudio de uma aba ou do computador.|Open your own music or share audio from a tab or your computer.|打开自己的音乐，或共享标签页或电脑的音频。|अपना संगीत खोलें या किसी टैब या कंप्यूटर का ऑडियो साझा करें।|Abre tu música o comparte el audio de una pestaña o de tu ordenador.|افتح موسيقاك أو شارك صوت علامة تبويب أو الكمبيوتر.
Só você e a música|Just you and the music|只有你与音乐|बस आप और संगीत|Solo tú y la música|أنت والموسيقى فقط
Entre em tela cheia para deixar o visual ocupar tudo.|Go fullscreen and let the visual fill your screen.|进入全屏，让视觉效果占满屏幕。|पूरी स्क्रीन खोलें और दृश्य को पूरे पर्दे पर फैलने दें।|Entra en pantalla completa y deja que el visual lo ocupe todo.|انتقل إلى ملء الشاشة ودع العرض يملأها.
Curta, brinque, crie|Enjoy, play, create|欣赏、玩转、创作|आनंद लें, प्रयोग करें, बनाएँ|Disfruta, juega, crea|استمتع وجرّب وابتكر
Curtir para assistir. Brincar para ajustar. Criar para fazer seu próprio visual.|Enjoy to watch. Play to adjust. Create to make your own visual.|选择欣赏来观看，玩转来调整，创作来制作自己的视觉效果。|देखने के लिए आनंद लें। बदलने के लिए प्रयोग करें। अपना दृश्य बनाने के लिए बनाएँ।|Disfrutar para mirar. Jugar para ajustar. Crear para hacer tu propio visual.|استمتع للمشاهدة. جرّب للتعديل. ابتكر لصنع عرضك الخاص.
Continuar|Continue|继续|जारी रखें|Continuar|متابعة
Pronto, vou explorar|Ready to explore|开始探索|एक्सप्लोर करने के लिए तैयार|Listo para explorar|جاهز للاستكشاف
Pular apresentação|Skip introduction|跳过介绍|परिचय छोड़ें|Saltar presentación|تخطي المقدمة
Preferências de cookies|Cookie preferences|Cookie 偏好设置|कुकी प्राथमिकताएँ|Preferencias de cookies|تفضيلات ملفات تعريف الارتباط
Podemos usar cookies para reconhecer sua próxima visita?|Can we use cookies to recognize your next visit?|我们可以使用 Cookie 来识别你的下次访问吗？|क्या हम आपकी अगली विज़िट पहचानने के लिए कुकीज़ का इस्तेमाल कर सकते हैं?|¿Podemos usar cookies para reconocer tu próxima visita?|هل يمكننا استخدام ملفات تعريف الارتباط للتعرّف عليك عند زيارتك القادمة؟
Com seu aceite, o Sentry recebe diagnósticos de erros sem gravação da sessão.|With your consent, Sentry receives error diagnostics without recording your session.|经您同意，Sentry 会接收错误诊断信息，但不会录制您的会话。|आपकी सहमति से Sentry को त्रुटि की जानकारी मिलती है। आपका सत्र रिकॉर्ड नहीं होता।|Con tu consentimiento, Sentry recibe diagnósticos de errores sin grabar la sesión.|بموافقتك، يتلقى Sentry بيانات تشخيص الأخطاء دون تسجيل الجلسة.
Desde a entrada, o Google Analytics recebe eventos de uso, desempenho e erros sem cookies de medição. Se recusar, os envios param. Se aceitar, usamos cookies para medir retornos.|From your first visit, Google Analytics receives usage, performance and error events without analytics cookies. Decline to stop sending events. Accept to allow cookies to measure return visits.|进入网站后，Google Analytics 会在不使用分析 Cookie 的情况下接收使用、性能和错误事件。拒绝后停止发送。接受后会使用 Cookie 衡量回访。|शुरू से Google Analytics को बिना एनालिटिक्स कुकी के उपयोग, प्रदर्शन और त्रुटियों की जानकारी मिलती है। मना करने पर भेजना बंद होता है। अनुमति देने पर दोबारा आने की गिनती के लिए कुकी इस्तेमाल होती हैं।|Desde tu llegada, Google Analytics recibe eventos de uso, rendimiento y errores sin cookies de medición. Si rechazas, se dejan de enviar. Si aceptas, usamos cookies para medir las visitas recurrentes.|منذ دخولك يتلقى Google Analytics أحداث الاستخدام والأداء والأخطاء دون ملفات تعريف ارتباط للقياس. الرفض يوقف الإرسال والقبول يتيح استخدام ملفات تعريف الارتباط لقياس الزيارات المتكررة.
Detalhes|Details|详情|विवरण|Detalles|التفاصيل
Aceitar|Accept|接受|स्वीकार करें|Aceptar|قبول
Recusar|Decline|拒绝|अस्वीकार करें|Rechazar|رفض
Permitir|Allow|允许|अनुमति दें|Permitir|السماح
Resetar tudo|Reset everything|全部重置|सब कुछ रीसेट करें|Restablecer todo|إعادة ضبط الكل
Apagar todos os dados do PutsPuts?|Delete all PutsPuts data?|删除 PutsPuts 的所有数据？|PutsPuts का सारा डेटा मिटाएँ?|¿Borrar todos los datos de PutsPuts?|هل تريد حذف كل بيانات PutsPuts؟
Este navegador perderá o histórico, os favoritos, os ajustes, as estatísticas, os presets salvos, os rascunhos do Lab e as músicas importadas.|This will delete your history, favorites, settings, stats, saved presets, Lab drafts and imported music in this browser.|这将删除此浏览器中的历史记录、收藏、设置、统计数据、已保存的预设、Lab 草稿和导入的音乐。|इस ब्राउज़र में आपका इतिहास, पसंदीदा, सेटिंग्स, आँकड़े, सहेजे गए प्रीसेट, Lab के ड्राफ़्ट और इम्पोर्ट किया गया संगीत मिट जाएगा।|Se borrarán de este navegador el historial, los favoritos, los ajustes, las estadísticas, los presets guardados, los borradores de Lab y la música importada.|سيُحذف من هذا المتصفح السجل والمفضلة والإعدادات والإحصاءات والإعدادات المسبقة المحفوظة ومسودات Lab والموسيقى المستوردة.
O cache e os cookies do PutsPuts serão limpos. Os arquivos originais no dispositivo ficam intactos.|PutsPuts cache and cookies will be cleared. Original files on your device will stay intact.|将清除 PutsPuts 的缓存和 Cookie。设备上的原始文件不会受到影响。|PutsPuts का कैश और कुकी मिट जाएँगे। आपके डिवाइस की मूल फ़ाइलें सुरक्षित रहेंगी।|Se borrarán la caché y las cookies de PutsPuts. Los archivos originales de tu dispositivo se conservarán.|سيتم مسح ذاكرة التخزين المؤقت وملفات تعريف الارتباط الخاصة بـ PutsPuts. ستبقى الملفات الأصلية على جهازك كما هي.
As abas do visualizador serão reiniciadas. Não dá para desfazer.|Visualizer tabs will restart. This cannot be undone.|可视化页面将重新加载。此操作无法撤销。|विज़ुअलाइज़र के टैब फिर से शुरू होंगे। इस कार्रवाई को पहले जैसा नहीं किया जा सकता।|Las pestañas del visualizador se reiniciarán. Esta acción no se puede deshacer.|ستُعاد تهيئة علامات تبويب العارض. لا يمكن التراجع عن هذا الإجراء.
Não foi possível concluir a limpeza. Feche as outras abas do PutsPuts e tente de novo.|Couldn’t finish clearing data. Close other PutsPuts tabs and try again.|未能完成清理。请关闭其他 PutsPuts 标签页后重试。|डेटा पूरी तरह नहीं मिट सका। PutsPuts के दूसरे टैब बंद करके फिर कोशिश करें।|No se pudo completar el borrado. Cierra las otras pestañas de PutsPuts e inténtalo de nuevo.|تعذر إكمال مسح البيانات. أغلق علامات تبويب PutsPuts الأخرى وحاول مجددًا.
Apagar tudo e reiniciar|Delete everything and restart|全部删除并重新启动|सब मिटाकर फिर शुरू करें|Borrar todo y reiniciar|حذف الكل وإعادة التشغيل
Apagando…|Deleting…|正在删除…|मिटाया जा रहा है…|Borrando…|جارٍ الحذف…
Rever tutorial|Replay tutorial|重看介绍|परिचय फिर देखें|Volver a ver la presentación|إعادة المقدمة
O som não começou. Tente novamente ou pule a apresentação.|Sound did not start. Try again or skip the introduction.|声音未开始播放。请重试或跳过介绍。|आवाज़ शुरू नहीं हुई। फिर कोशिश करें या परिचय छोड़ें।|El sonido no empezó. Inténtalo de nuevo o salta la presentación.|لم يبدأ الصوت. حاول مجددًا أو تخطَّ المقدمة.
`.trim().split('\n')) {
    const [source,...translations]=row.split('|');messages.set(source,translations);
  }

  // UI, visual descriptions and capture controls.
  for (const row of `
. O Vórtice de vidro foi criado para o PutsPuts.|. Glass Vortex was made for PutsPuts.|。玻璃漩涡是为 PutsPuts 原创的。|। काँच का भँवर PutsPuts के लिए बनाया गया है।|. Vórtice de vidrio se creó para PutsPuts.|. صُممت دوامة الزجاج خصيصًا لـ PutsPuts.
é um visualizador de música criado por Ryan Geiss para o Winamp. Cada preset .milk traz fórmulas que transformam o som em cores, formas e movimento.|is a music visualizer Ryan Geiss created for Winamp. Each .milk preset uses formulas to turn sound into color, shapes and motion.|是 Ryan Geiss 为 Winamp 开发的音乐可视化工具。每个 .milk 预设都用公式将声音变成色彩、形状和运动。|संगीत को दृश्य में बदलने वाला एक टूल है जिसे Ryan Geiss ने Winamp के लिए बनाया। हर .milk प्रीसेट सूत्रों से ध्वनि को रंग, आकार और गति में बदलता है।|es un visualizador de música creado por Ryan Geiss para Winamp. Cada preset .milk usa fórmulas para transformar el sonido en colores, formas y movimiento.|أداة لعرض الموسيقى بصريًا طوّرها Ryan Geiss لبرنامج Winamp. يستخدم كل إعداد ‎.milk معادلات تحوّل الصوت إلى ألوان وأشكال وحركة.
Os clássicos incluídos vêm de|Included classics come from|内置经典预设来自|यहाँ के क्लासिक प्रीसेट का स्रोत है|Los clásicos incluidos provienen de|مصدر الإعدادات الكلاسيكية المرفقة هو
Quer mais? Explore a coleção Cream of the Crop do projectM ou importe arquivos .milk do seu dispositivo.|Want more? Browse projectM’s Cream of the Crop collection or import .milk files from your device.|想看更多？浏览 projectM 的 Cream of the Crop 合集或从设备导入 .milk 文件。|और चाहिए? projectM का Cream of the Crop संग्रह देखें या अपने डिवाइस से .milk फ़ाइलें आयात करें।|¿Quieres más? Explora la colección Cream of the Crop de projectM o importa archivos .milk de tu dispositivo.|هل تريد المزيد؟ تصفّح مجموعة Cream of the Crop من projectM أو استورد ملفات ‎.milk من جهازك.
Gabriel Saraiva criou o PutsPuts, selecionou os visuais e ajustou como cada um reage à música. Usou IA para escrever código e testar ideias.|Gabriel Saraiva created PutsPuts, selected the visuals and tuned how they react to music. He used AI to write code and test ideas.|Gabriel Saraiva 创建了 PutsPuts，挑选视觉效果并调校它们对音乐的响应。他使用 AI 编写代码和测试创意。|Gabriel Saraiva ने PutsPuts बनाया, दृश्य चुने और संगीत पर उनकी प्रतिक्रिया को निखारा। उन्होंने कोड लिखने और विचार आज़माने के लिए AI का उपयोग किया।|Gabriel Saraiva creó PutsPuts, eligió los visuales y ajustó su respuesta a la música. Usó IA para escribir código y probar ideas.|أنشأ Gabriel Saraiva مشروع PutsPuts واختار المؤثرات وضبط استجابتها للموسيقى. استخدم الذكاء الاصطناعي لكتابة الشفرة واختبار الأفكار.
Como o som vira imagem|How sound becomes an image|声音如何变成画面|ध्वनि से चित्र कैसे बनते हैं|Cómo se convierte el sonido en imagen|كيف يتحوّل الصوت إلى صورة
A Web Audio API separa o som por frequência. Medimos a intensidade de cada faixa e estimamos o ritmo para animar traços, cores e câmeras com p5.js e shaders GLSL em WebGL.|The Web Audio API splits sound into frequencies. We measure the strength of each band and estimate the beat to animate lines, colors and cameras with p5.js and GLSL shaders in WebGL.|Web Audio API 将声音分解成不同频率。我们测量各频段的强度并估算节奏，用 p5.js 和 WebGL 中的 GLSL 着色器控制线条、色彩与镜头。|Web Audio API ध्वनि को आवृत्तियों में बाँटता है। हम हर बैंड की तीव्रता मापकर ताल का अनुमान लगाते हैं और p5.js व WebGL में GLSL शेडर से रेखाओं, रंगों और कैमरों को गति देते हैं।|La Web Audio API separa el sonido por frecuencias. Medimos la intensidad de cada banda y estimamos el ritmo para animar trazos, colores y cámaras con p5.js y shaders GLSL en WebGL.|تفصل Web Audio API الصوت حسب التردد. نقيس شدة كل نطاق ونقدّر الإيقاع لتحريك الخطوط والألوان والكاميرات باستخدام p5.js وبرامج تظليل GLSL في WebGL.
O navegador usa a Web Audio API para analisar o som. A janela de captura compartilha as medições com o PutsPuts via BroadcastChannel. Os visuais são desenhados com p5.js e shaders em WebGL.|The browser analyzes sound with the Web Audio API. The capture window shares measurements via BroadcastChannel. Visuals use p5.js and WebGL shaders.|浏览器使用 Web Audio API 分析声音。捕获窗口通过 BroadcastChannel 共享测量数据。画面由 p5.js 和 WebGL 着色器绘制。|ब्राउज़र Web Audio API से ध्वनि का विश्लेषण करता है। कैप्चर विंडो BroadcastChannel से आँकड़े साझा करती है। दृश्य p5.js और WebGL शेडर से बनते हैं।|El navegador analiza el sonido con la Web Audio API. La ventana de captura comparte las mediciones mediante BroadcastChannel. Los efectos usan p5.js y shaders de WebGL.|يحلل المتصفح الصوت باستخدام Web Audio API. تشارك نافذة الالتقاط القياسات عبر BroadcastChannel. تُرسم المؤثرات باستخدام p5.js وبرامج تظليل WebGL.
Inspiração, visuais e rádios|Inspiration, visuals and radio|灵感、视觉效果与电台|प्रेरणा, दृश्य और रेडियो|Inspiración, visuales y radios|الإلهام والمؤثرات والإذاعات
Uma criação do PutsPuts, projeto de Gabriel Saraiva. Esta coleção homenageia o olhar de Posy sobre os aparelhos de áudio.|Created by PutsPuts, a project by Gabriel Saraiva. This collection pays tribute to Posy's eye for audio equipment.|由 Gabriel Saraiva 的 PutsPuts 项目创作。这一系列向 Posy 观察音响设备的独特眼光致敬。|Gabriel Saraiva की परियोजना PutsPuts की रचना। यह संग्रह ऑडियो उपकरणों को देखने के Posy के नज़रिए को समर्पित है।|Una creación de PutsPuts, proyecto de Gabriel Saraiva. Esta colección rinde homenaje a la mirada de Posy sobre los equipos de audio.|من إبداع PutsPuts، مشروع Gabriel Saraiva. تحيّي هذه المجموعة نظرة Posy إلى أجهزة الصوت.
Recomendamos|We recommend|推荐观看|हमारी सिफ़ारिश है|Recomendamos|نوصي بمشاهدة
VFD Displays, de Posy|VFD Displays by Posy|Posy 的《VFD Displays》|Posy का VFD Displays|VFD Displays, de Posy|VFD Displays من Posy
Vale reparar em como a luz revela a espessura de uma tecla e, bem de perto, a grade sobre as letras acesas.|Look for the way light reveals the thickness of a button and, in close-up, the grid over the glowing letters.|留意光线如何显出按键的厚度，以及特写中亮起的字母上方的网格。|ध्यान दें कि रोशनी बटन की मोटाई कैसे दिखाती है और क्लोज़-अप में चमकते अक्षरों के ऊपर की जाली कैसी दिखती है।|Fíjate en cómo la luz revela el grosor de un botón y, en primer plano, la rejilla sobre las letras encendidas.|لاحظ كيف يكشف الضوء سماكة أحد الأزرار، وكيف تظهر الشبكة فوق الحروف المضيئة في اللقطة المقرّبة.
O AVS do Winamp inspirou o projeto. Usamos Butterchurn para exibir presets MilkDrop e milkdrop-preset-converter para converter arquivos .milk. A API do GitHub lista o acervo do projectM. As rádios vêm da API do Radio Browser e de uma seleção própria.|Winamp’s AVS inspired this project. Butterchurn renders MilkDrop presets and milkdrop-preset-converter converts .milk files. The GitHub API lists the projectM collection. Stations come from the Radio Browser API and our own picks.|项目灵感来自 Winamp 的 AVS。我们用 Butterchurn 渲染 MilkDrop 预设，用 milkdrop-preset-converter 转换 .milk 文件，通过 GitHub API 列出 projectM 合集。电台来自 Radio Browser API 和我们的精选列表。|प्रेरणा Winamp के AVS से मिली। Butterchurn से MilkDrop प्रीसेट दिखते हैं और milkdrop-preset-converter से .milk फ़ाइलें बदलती हैं। GitHub API से projectM संग्रह की सूची मिलती है। रेडियो स्टेशन Radio Browser API और हमारी पसंद से आते हैं।|El AVS de Winamp inspiró el proyecto. Usamos Butterchurn para mostrar presets MilkDrop y milkdrop-preset-converter para convertir archivos .milk. La API de GitHub lista la colección de projectM. Las radios vienen de la API de Radio Browser y de nuestra selección.|استلهمنا المشروع من AVS في Winamp. نستخدم Butterchurn لعرض إعدادات MilkDrop وmilkdrop-preset-converter لتحويل ملفات ‎.milk. تعرض واجهة GitHub API قائمة projectM. تأتي الإذاعات من Radio Browser API ومن اختياراتنا.
O Google Analytics mede uso, desempenho e erros desde a entrada. Recusar interrompe os envios futuros. Só usamos cookies de medição com aceite. Não enviamos o áudio ao Analytics.|Google Analytics measures usage, performance and errors from entry. Declining stops future sends. Analytics cookies require acceptance. Audio is never sent to Analytics.|Google Analytics 从进入时开始衡量使用、性能和错误。拒绝后停止发送。只有同意后才使用分析 Cookie。不会向 Analytics 发送音频。|Google Analytics शुरू से उपयोग, प्रदर्शन और त्रुटियाँ मापता है। मना करने पर आगे डेटा नहीं भेजा जाता। कुकी के लिए सहमति ज़रूरी है। Analytics को ऑडियो नहीं भेजा जाता।|Google Analytics mide uso, rendimiento y errores desde la entrada. Rechazar detiene los envíos futuros. Solo usamos cookies de medición con permiso. No enviamos audio a Analytics.|يقيس Google Analytics الاستخدام والأداء والأخطاء منذ الدخول. الرفض يوقف الإرسال مستقبلاً وملفات القياس تتطلب الموافقة. لا يُرسل الصوت إلى Analytics.
Aleatório · por música|Shuffle by track|按曲目随机|हर गाने पर फेरबदल|Aleatorio por canción|عشوائي لكل مقطع
Anterior|Previous|上一页|पिछला|Anterior|السابق
Baixar o código do preset|Download preset code|下载预设代码|प्रीसेट कोड डाउनलोड करें|Descargar código del preset|تنزيل شفرة الإعداد
Base: Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0|Based on Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0|基于 Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0|मूल रचना Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0|Basado en Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0|مبني على Nebular Afterglow · Geckoo1337 · CC BY-NC-SA 4.0
Beethoven · 5ª Sinfonia (Allegro con brio)|Beethoven · Symphony No. 5 (Allegro con brio)|贝多芬 · 第五交响曲（Allegro con brio）|बीथोवेन · पाँचवीं सिम्फनी (Allegro con brio)|Beethoven · 5.ª sinfonía (Allegro con brio)|بيتهوفن · السيمفونية الخامسة (Allegro con brio)
CRÉDITOS DO VISUAL|VISUAL CREDITS|视觉效果署名|दृश्य श्रेय|CRÉDITOS DEL VISUAL|حقوق المؤثر
Conexão de áudio|Audio connection|音频连接|ऑडियो कनेक्शन|Conexión de audio|اتصال الصوت
Matiz|Hue|色相|वर्ण|Matiz|تدرّج اللون
Cores sugeridas|Suggested colors|推荐颜色|सुझाए गए रंग|Colores sugeridos|ألوان مقترحة
Hex|Hex|Hex|Hex|Hex|Hex
Código hexadecimal|Hex color code|十六进制颜色代码|हेक्स रंग कोड|Código hexadecimal|رمز اللون السداسي
Use três ou seis dígitos hexadecimais.|Enter three or six hexadecimal digits.|请输入三位或六位十六进制数字。|तीन या छह हेक्स अंक दर्ज करें।|Introduce tres o seis dígitos hexadecimales.|أدخل ثلاثة أو ستة أرقام سداسية عشرية.
Cor do palco|Stage color|舞台颜色|मंच का रंग|Color del escenario|لون المسرح
Cores do palco|Stage colors|舞台配色|मंच के रंग|Colores del escenario|ألوان المسرح
Créditos do visual|Visual credits|视觉效果署名|दृश्य श्रेय|Créditos del visual|حقوق المؤثر
Dinâmico acompanha as frases da música. Por música troca de visual a cada faixa ou após 6 segundos de silêncio em fontes contínuas.|Dynamic follows musical phrases. By track switches visuals with each song or after 6 seconds of silence in a continuous stream.|动态模式跟随乐句。按曲目模式在切歌时或连续音源静音 6 秒后切换画面。|डायनेमिक संगीत के वाक्यांशों का अनुसरण करता है। प्रति गीत मोड में गाना बदलने पर या लगातार स्ट्रीम में 6 सेकंड की चुप्पी के बाद दृश्य बदलता है।|Dinámico sigue las frases musicales. Por canción cambia el visual con cada tema o tras 6 segundos de silencio en fuentes continuas.|يتبع الوضع الديناميكي الجمل الموسيقية. يتغير المؤثر لكل مقطع جديد أو بعد 6 ثوانٍ من الصمت في البث المستمر.
Em poucas linhas de GLSL, Geckoo1337 deforma o espaço para criar nuvens que parecem se dobrar em profundidade. Um halo de inversões fractais dá ao centro o brilho de um pôr do sol visto do espaço.|With a few lines of GLSL, Geckoo1337 bends space into clouds that seem to fold in depth. A halo of fractal inversions lights the center like a sunset seen from space.|Geckoo1337 用几行 GLSL 扭曲空间，让云层向深处折叠。分形反演的光环照亮中心，宛如从太空看到的日落。|Geckoo1337 ने GLSL की कुछ पंक्तियों में अंतरिक्ष को मोड़कर गहराई में मुड़ते बादल बनाए। फ्रैक्टल उलटाव का प्रभामंडल केंद्र को अंतरिक्ष से दिखते सूर्यास्त जैसा चमकाता है।|Con unas líneas de GLSL, Geckoo1337 deforma el espacio y crea nubes que se pliegan en profundidad. Un halo de inversiones fractales ilumina el centro como una puesta de sol desde el espacio.|يثني Geckoo1337 الفضاء ببضعة أسطر من GLSL لتبدو السحب كأنها تنطوي في العمق. تضيء هالة من الانعكاسات الكسورية المركز كغروب يُرى من الفضاء.
Estado da captura|Capture status|采集状态|कैप्चर स्थिति|Estado de captura|حالة الالتقاط
Explorar acervo do projectM|Browse the projectM archive|浏览 projectM 合集|projectM संग्रह देखें|Explorar el archivo de projectM|استكشف أرشيف projectM
Exportar código|Export code|导出代码|कोड निर्यात करें|Exportar código|تصدير الشفرة
Faixa anterior|Previous track|上一曲|पिछला गाना|Pista anterior|المقطع السابق
Fechar créditos|Close credits|关闭署名|श्रेय बंद करें|Cerrar créditos|إغلاق الحقوق
Fixar interface|Pin controls|固定控件|नियंत्रण पिन करें|Fijar controles|تثبيت عناصر التحكم
Importar código|Import code|导入代码|कोड आयात करें|Importar código|استيراد الشفرة
Navegador|Browser|浏览器|ब्राउज़र|Navegador|المتصفح
Nível de áudio|Audio level|音量电平|ऑडियो स्तर|Nivel de audio|مستوى الصوت
O que mudou no PutsPuts|What changed in PutsPuts|PutsPuts 中的改动|PutsPuts में क्या बदला|Qué cambió en PutsPuts|ما تغير في PutsPuts
Dinâmica|Dynamic|动态|गतिशील|Dinámica|ديناميكية
Escolha como o visual usa as cores.|Choose how the visual uses color.|选择视觉效果的配色方式。|चुनें कि दृश्य में रंगों का उपयोग कैसे हो।|Elige cómo se usan los colores en el visual.|اختر كيف يستخدم المشهد الألوان.
O visual combina tons próximos e cores de contraste por objeto, camada ou traço.|The visual combines related tones and contrasting colors by object, layer or stroke.|视觉效果按对象、图层或笔触搭配相近色与对比色。|दृश्य हर वस्तु, परत या रेखा के लिए मिलते-जुलते और विपरीत रंगों का संयोजन चुनता है।|El visual combina tonos cercanos y colores de contraste por objeto, capa o trazo.|يمزج المشهد بين الدرجات المتقاربة والألوان المتباينة لكل عنصر أو طبقة أو ضربة فرشاة.
Originais|Originals|原始配色|मूल|Originales|الأصلية
Parar reprodução|Stop playback|停止播放|प्लेबैक रोकें|Detener reproducción|إيقاف التشغيل
Posição na faixa|Track position|播放位置|गाने में स्थिति|Posición en la pista|موضع التشغيل
Preset atual|Current preset|当前预设|मौजूदा प्रीसेट|Preset actual|الإعداد الحالي
Opções do shader|Shader options|着色器选项|शेडर विकल्प|Opciones del shader|خيارات المظلّل
Presets personalizados executam o código que você carregar.|Custom presets run the code you load.|自定义预设会执行您加载的代码。|कस्टम प्रीसेट आपके लोड किए कोड को चलाते हैं।|Los presets personalizados ejecutan el código que cargues.|تشغّل الإعدادات المخصصة الشفرة التي تحمّلها.
Preto e branco|Black and white|黑白|श्वेत-श्याम|Blanco y negro|أبيض وأسود
Próxima|Next|下一页|अगला|Siguiente|التالي
Próxima faixa|Next track|下一曲|अगला गाना|Pista siguiente|المقطع التالي
Referência da API|API reference|API 参考|API संदर्भ|Referencia de la API|مرجع API
Reprodução de arquivos locais|Local file playback|播放本地文件|स्थानीय फ़ाइल प्लेबैक|Reproducción de archivos locales|تشغيل الملفات المحلية
Ritmo do palco|Stage rhythm|舞台节奏|मंच की लय|Ritmo del escenario|إيقاع المسرح
Seu estilo fica salvo no seu navegador.|Your style is saved in this browser.|您的风格保存在此浏览器中。|आपकी शैली इसी ब्राउज़र में सहेजी जाती है।|Tu estilo se guarda en este navegador.|يُحفظ نمطك في هذا المتصفح.
Shader original de|Original shader by|原始着色器作者|मूल शेडर के रचयिता|Shader original de|برنامج التظليل الأصلي من
Skidmore College Orchestra · Domínio público|Skidmore College Orchestra · Public domain|Skidmore College Orchestra · 公有领域|Skidmore College Orchestra · सार्वजनिक डोमेन|Skidmore College Orchestra · Dominio público|Skidmore College Orchestra · ملكية عامة
Sépia|Sepia|棕褐色|सीपिया|Sepia|بني داكن
Trocar a qualidade reinicia o visual e mantém o áudio. No modo automático, os shaders ajustam resolução e efeitos.|Changing quality restarts the visual while audio continues. In auto mode, shaders adjust resolution and effects.|更改画质会重启画面，音频继续播放。自动模式下着色器会调整分辨率和效果。|गुणवत्ता बदलने पर दृश्य फिर से शुरू होता है और ऑडियो चलता रहता है। ऑटो मोड में शेडर रिज़ॉल्यूशन और प्रभाव बदलते हैं।|Cambiar la calidad reinicia el visual sin interrumpir el audio. En modo automático los shaders ajustan la resolución y los efectos.|يُعيد تغيير الجودة تشغيل المؤثر مع استمرار الصوت. تضبط برامج التظليل الدقة والتأثيرات تلقائيًا في الوضع التلقائي.
Uma cor|Single color|单色|एक रंग|Un color|لون واحد
Ver o shader no Shadertoy ↗|View shader on Shadertoy ↗|在 Shadertoy 查看着色器 ↗|Shadertoy पर शेडर देखें ↗|Ver shader en Shadertoy ↗|عرض برنامج التظليل على Shadertoy ↗
＋ Novo shader|＋ New shader|＋ 新建着色器|＋ नया शेडर|＋ Nuevo shader|＋ برنامج تظليل جديد
＋ Novo sketch|＋ New sketch|＋ 新建草图|＋ नया स्केच|＋ Nuevo sketch|＋ رسم جديد
Reproduzir|Play|播放|चलाएँ|Reproducir|تشغيل
Geometria das ondas|Wave geometry|波形几何|तरंग ज्यामिति|Geometría de ondas|هندسة الموجات
Traçado X/Y com os dois canais de áudio.|X/Y plot of both audio channels.|双声道 X/Y 轨迹。|दोनों ऑडियो चैनलों का X/Y आलेख।|Trazo X/Y de ambos canales de audio.|رسم X/Y لقناتي الصوت.
Dois anéis se deformam com os canais esquerdo e direito.|Two rings bend with the left and right channels.|左右声道使两个圆环变形。|बाएँ और दाएँ चैनल दो छल्लों को मोड़ते हैं।|Dos anillos se deforman con los canales izquierdo y derecho.|تتغير حلقتان مع القناتين اليمنى واليسرى.
A onda percorre uma teia de curvas e reflexos.|The wave follows a web of curves and reflections.|波形穿过曲线和倒影织成的网络。|तरंग वक्रों और प्रतिबिंबों के जाल में चलती है।|La onda recorre una red de curvas y reflejos.|تجتاز الموجة شبكة من المنحنيات والانعكاسات.
Dois traços se abrem ao ritmo da soma dos canais.|Two lines open to the rhythm of the combined channels.|两条线随声道合成节奏展开。|दो रेखाएँ संयुक्त चैनलों की लय पर खुलती हैं।|Dos trazos se abren al ritmo de la suma de los canales.|ينفتح خطان على إيقاع القناتين معًا.
Órbitas pulsantes desenhadas pelas ondas estéreo.|Stereo waves draw pulsing orbits.|立体声波绘出脉动轨道。|स्टीरियो तरंगें धड़कती कक्षाएँ बनाती हैं।|Ondas estéreo dibujan órbitas pulsantes.|ترسم موجات الستيريو مدارات نابضة.
Graves modulam o avanço e o foco. Médios guiam a rotação e a cor.|Bass controls motion and focus. Mids guide rotation and color.|低音调节前进与焦点，中音控制旋转和色彩。|बास गति और फ़ोकस, मध्य स्वर घुमाव और रंग बदलते हैं।|Los graves modulan el avance y el enfoque. Los medios guían el giro y el color.|يتحكم الجهير بالتقدم والتركيز والمتوسط بالدوران واللون.
Domínio público|Public domain|公有领域|सार्वजनिक डोमेन|Dominio público|ملكية عامة
CC BY-SA 4.0 · obra em domínio público|CC BY-SA 4.0 · composition in the public domain|CC BY-SA 4.0 · 曲目属公有领域|CC BY-SA 4.0 · रचना सार्वजनिक डोमेन में|CC BY-SA 4.0 · obra de dominio público|CC BY-SA 4.0 · المقطوعة ملكية عامة
Alan Sim · transcrição|Alan Sim · transcription|Alan Sim · 记谱|Alan Sim · लिप्यंतरण|Alan Sim · transcripción|Alan Sim · تدوين موسيقي
Vivaldi · As Quatro Estações: Primavera (Allegro)|Vivaldi · The Four Seasons: Spring (Allegro)|维瓦尔第 · 四季：春（快板）|विवाल्डी · चार ऋतुएँ: वसंत (Allegro)|Vivaldi · Las cuatro estaciones: Primavera (Allegro)|فيفالدي · الفصول الأربعة: الربيع (أليغرو)
Chopin · Noturno nº 2 em Mi bemol, Op. 9|Chopin · Nocturne No. 2 in E-flat, Op. 9|肖邦 · 降 E 大调第 2 号夜曲，作品 9|शोपैं · ई फ़्लैट में नॉक्टर्न नं. 2, ओपस 9|Chopin · Nocturno n.º 2 en mi bemol, op. 9|شوبان · ليلية رقم 2 بمي بيمول، مصنف 9
Eletrônica|Electronic|电子音乐|इलेक्ट्रॉनिक|Electrónica|إلكترونية
Épica · aventura|Epic · adventure|史诗 · 冒险|महाकाव्य · रोमांच|Épica · aventura|ملحمية · مغامرة
Reggae suave|Soft reggae|轻柔雷鬼|मधुर रेगे|Reggae suave|ريغي هادئ
Papel escuro|Dark paper|深色纸|गहरा कागज़|Papel oscuro|ورق داكن
a.visualLevel(db) / a.amplitude(valor)|a.visualLevel(db) / a.amplitude(value)|a.visualLevel(db) / a.amplitude(值)|a.visualLevel(db) / a.amplitude(मान)|a.visualLevel(db) / a.amplitude(valor)|a.visualLevel(db) / a.amplitude(قيمة)
Clássicos do MilkDrop|MilkDrop classics|MilkDrop 经典|MilkDrop क्लासिक|Clásicos de MilkDrop|كلاسيكيات MilkDrop
MilkDrop clássico|Classic MilkDrop|经典 MilkDrop|क्लासिक MilkDrop|MilkDrop clásico|MilkDrop كلاسيكي
Fractais MilkDrop|MilkDrop fractals|MilkDrop 分形|MilkDrop फ्रैक्टल|Fractales MilkDrop|كسوريات MilkDrop
MilkDrop · acervo do projectM|MilkDrop · projectM archive|MilkDrop · projectM 合集|MilkDrop · projectM संग्रह|MilkDrop · archivo de projectM|MilkDrop · أرشيف projectM
Carregando acervo do projectM…|Loading projectM archive…|正在加载 projectM 合集…|projectM संग्रह लोड हो रहा है…|Cargando archivo de projectM…|جارٍ تحميل أرشيف projectM…
Não foi possível abrir o acervo|Could not open the archive|无法打开合集|संग्रह नहीं खुला|No se pudo abrir el archivo|تعذّر فتح الأرشيف
Importando presets MilkDrop…|Importing MilkDrop presets…|正在导入 MilkDrop 预设…|MilkDrop प्रीसेट आयात हो रहे हैं…|Importando presets MilkDrop…|جارٍ استيراد إعدادات MilkDrop…
Arquivo .milk inválido. Esperado: [preset00].|Invalid .milk file. Expected [preset00].|无效的 .milk 文件，需要 [preset00]。|अमान्य .milk फ़ाइल। [preset00] चाहिए।|Archivo .milk no válido. Se esperaba [preset00].|ملف ‎.milk غير صالح. المطلوب ‎[preset00].
O preset MilkDrop excede 1 MB.|MilkDrop preset exceeds 1 MB.|MilkDrop 预设超过 1 MB。|MilkDrop प्रीसेट 1 MB से बड़ा है।|El preset MilkDrop supera 1 MB.|يتجاوز إعداد MilkDrop حجم 1 MB.
Não foi possível converter o preset MilkDrop.|Could not convert MilkDrop preset.|无法转换 MilkDrop 预设。|MilkDrop प्रीसेट नहीं बदल सका।|No se pudo convertir el preset MilkDrop.|تعذّر تحويل إعداد MilkDrop.
Arquivo MilkDrop indisponível.|MilkDrop file unavailable.|MilkDrop 文件不可用。|MilkDrop फ़ाइल उपलब्ध नहीं है।|Archivo MilkDrop no disponible.|ملف MilkDrop غير متاح.
Catálogo do projectM incompleto.|Incomplete projectM catalog.|projectM 目录不完整。|projectM सूची अधूरी है।|Catálogo de projectM incompleto.|فهرس projectM غير مكتمل.
Cópia local|Local copy|本地副本|स्थानीय प्रति|Copia local|نسخة محلية
MilkDrop requer WebGL 2.|MilkDrop requires WebGL 2.|MilkDrop 需要 WebGL 2。|MilkDrop को WebGL 2 चाहिए।|MilkDrop requiere WebGL 2.|يتطلب MilkDrop إصدار WebGL 2.
Áudio da aba|Tab audio|标签页音频|टैब ऑडियो|Audio de la pestaña|صوت علامة التبويب
Áudio da janela|Window audio|窗口音频|विंडो ऑडियो|Audio de la ventana|صوت النافذة
Áudio da tela|Screen audio|屏幕音频|स्क्रीन ऑडियो|Audio de la pantalla|صوت الشاشة
Captura ativa|Capture active|正在采集|कैप्चर चालू|Captura activa|الالتقاط نشط
Captura pausada|Capture paused|采集已暂停|कैप्चर रुका है|Captura en pausa|الالتقاط متوقف مؤقتًا
Fonte sem áudio|Source has no audio|来源无音频|स्रोत में ऑडियो नहीं है|Fuente sin audio|المصدر بلا صوت
Compartilhamento cancelado ou bloqueado.|Sharing canceled or blocked.|共享已取消或被阻止。|साझाकरण रद्द या अवरुद्ध है।|Se canceló o bloqueó el uso compartido.|أُلغيت المشاركة أو حُظرت.
Compartilhamento indisponível neste navegador.|Sharing unavailable in this browser.|此浏览器不支持共享。|इस ब्राउज़र में साझाकरण उपलब्ध नहीं है।|Este navegador no permite compartir.|المشاركة غير متاحة في هذا المتصفح.
Conexão indisponível. Compartilhe áudio na página principal.|Connection unavailable. Share audio on the main page.|连接不可用，请在主页共享音频。|कनेक्शन उपलब्ध नहीं है। मुख्य पृष्ठ पर ऑडियो साझा करें।|Conexión no disponible. Comparte audio en la página principal.|الاتصال غير متاح. شارك الصوت في الصفحة الرئيسية.
Microfone indisponível neste navegador.|Microphone unavailable in this browser.|此浏览器无法使用麦克风。|इस ब्राउज़र में माइक्रोफ़ोन उपलब्ध नहीं है।|Micrófono no disponible en este navegador.|الميكروفون غير متاح في هذا المتصفح.
Iniciar modo aleatório|Start shuffle|开启随机模式|फेरबदल शुरू करें|Iniciar modo aleatorio|تشغيل الوضع العشوائي
Parar modo aleatório|Stop shuffle|关闭随机模式|फेरबदल रोकें|Detener modo aleatorio|إيقاف الوضع العشوائي
Desafixar interface|Unpin controls|取消固定控件|नियंत्रण अनपिन करें|Desfijar controles|إلغاء تثبيت عناصر التحكم
Velocidade do preset|Preset speed|预设速度|प्रीसेट गति|Velocidad del preset|سرعة الإعداد
Luminosidade do preset|Preset brightness|预设亮度|प्रीसेट चमक|Brillo del preset|سطوع الإعداد
Saturação|Saturation|饱和度|संतृप्ति|Saturación|التشبع
Rotação de matiz|Hue rotation|色相旋转|रंग चक्र|Rotación de tono|تدوير الصبغة
Resposta à música|Music response|音乐响应|संगीत पर प्रतिक्रिया|Respuesta a la música|التفاعل مع الموسيقى
Halo do fósforo|Phosphor glow|磷光|फ़ॉस्फ़र चमक|Brillo del fósforo|وهج الفوسفور
Segmentos apagados|Unlit segments|未点亮区段|बुझे खंड|Segmentos apagados|الأجزاء المطفأة
Sensibilidade das barras|Bar sensitivity|柱形灵敏度|बार संवेदनशीलता|Sensibilidad de barras|حساسية الأشرطة
Velocidade da mutação|Mutation speed|变形速度|बदलाव गति|Velocidad de mutación|سرعة التحول
Persistência dos rastros|Trail persistence|拖尾持续时间|लकीरों की अवधि|Persistencia de estelas|مدة بقاء الآثار
Halo|Glow|光晕|आभा|Halo|هالة
Velocidade das fissuras|Crack speed|裂纹速度|दरारों की गति|Velocidad de las grietas|سرعة التشققات
Intensidade da tinta|Ink intensity|墨色强度|स्याही की तीव्रता|Intensidad de tinta|شدة الحبر
Papel|Paper|纸张|कागज़|Papel|الورق
Claro|Light|浅色|हल्का|Claro|فاتح
Escuro|Dark|深色|गहरा|Oscuro|داكن
Este visual acompanha o sinal em tempo real.|This visual follows the live signal.|此画面实时跟随信号。|यह दृश्य रीयल टाइम में सिग्नल के साथ बदलता है।|Este visual sigue la señal en tiempo real.|يتبع هذا المشهد الإشارة في الوقت الفعلي.
Ajuste a resposta ao sinal de áudio.|Adjust how the visual responds to audio.|调整画面对音频信号的响应。|ऑडियो सिग्नल पर दृश्य की प्रतिक्रिया बदलें।|Ajusta la respuesta a la señal de audio.|اضبط استجابة المشهد للإشارة الصوتية.
O Rithym alterna um plano geral e cinco closes. Sem fonte de áudio, a câmera mostra uma prévia do percurso.|Rithym alternates one wide shot and five close-ups. With no audio source, the camera previews the route.|Rithym 在一个全景和五个特写之间交替。未连接音频源时，镜头会预览路线。|Rithym एक वाइड शॉट के बाद पाँच क्लोज़-अप दिखाता है। ऑडियो स्रोत के बिना कैमरा रास्ते की झलक दिखाता है।|Rithym alterna un plano general y cinco primeros planos. Sin una fuente de audio, la cámara muestra una vista previa del recorrido.|يتناوب Rithym بين لقطة واسعة وخمس لقطات مقرّبة. عند عدم توصيل مصدر صوت، تعرض الكاميرا معاينة للمسار.
Brilho da linha musical|Music line brightness|音乐线亮度|संगीत रेखा की चमक|Brillo de la línea musical|سطوع خط الموسيقى
Original|Original|原始|मूल|Original|أصلي
Calma|Calm|平静|शांत|Tranquila|هادئة
Viva|Vivid|鲜明|जीवंत|Viva|نابضة
Noturna|Night|夜间|रात्रि|Nocturna|ليلية
Prismática|Prismatic|棱彩|प्रिज़्मीय|Prismática|منشورية
Fechar|Close|关闭|बंद करें|Cerrar|إغلاق
Deixe uma música tocando em outra aba.|Play music in another tab.|在另一个标签页中播放音乐。|किसी दूसरे टैब में संगीत चलाएँ।|Pon música en otra pestaña.|شغّل الموسيقى في علامة تبويب أخرى.
Primeiro, clique em “{action}”.|First, click “{action}”.|先点击“{action}”。|पहले “{action}” पर क्लिक करें।|Primero, haz clic en «{action}».|انقر أولًا على «{action}».
Apps|Apps|应用|ऐप्स|Apps|التطبيقات
Outro|Other|其他|अन्य|Otro|أخرى
Áudio da tela indisponível|Screen audio unavailable|无法共享屏幕音频|स्क्रीन ऑडियो उपलब्ध नहीं है|Audio de pantalla no disponible|صوت الشاشة غير متاح
O compartilhamento de tela pode enviar só a imagem. Para compartilhar som, abra o PutsPuts no Chrome ou Edge no computador. Aqui, use o microfone ou um arquivo de música.|Screen sharing may send only video. For sound, open PutsPuts in desktop Chrome or Edge. Here, use a microphone or music file.|屏幕共享可能仅传输画面。要共享声音，请在电脑上用 Chrome 或 Edge 打开 PutsPuts。此处可使用麦克风或音乐文件。|स्क्रीन शेयर करने पर केवल वीडियो मिल सकता है। आवाज़ के लिए कंप्यूटर पर Chrome या Edge में PutsPuts खोलें। यहाँ माइक्रोफ़ोन या संगीत फ़ाइल का उपयोग करें।|Es posible que solo se comparta la imagen. Para compartir sonido, abre PutsPuts en Chrome o Edge en el ordenador. Aquí puedes usar el micrófono o un archivo de música.|قد تقتصر مشاركة الشاشة على الصورة. لمشاركة الصوت، افتح PutsPuts في Chrome أو Edge على الكمبيوتر. يمكنك هنا استخدام الميكروفون أو ملف موسيقى.
Demonstração · {browser}|{browser} demo|{browser} 演示|{browser} डेमो|Demostración · {browser}|عرض توضيحي · {browser}
Toque uma música no app {app} e deixe a janela aberta.|Play music in the {app} app and leave its window open.|在 {app} 应用中播放音乐并保持窗口打开。|{app} ऐप में संगीत चलाएँ और उसकी विंडो खुली रखें।|Pon música en la aplicación de {app} y deja la ventana abierta.|شغّل الموسيقى في تطبيق {app} واترك النافذة مفتوحة.
Selecione a janela do app {app}.|Select the {app} window.|选择 {app} 窗口。|{app} विंडो चुनें।|Selecciona la ventana de {app}.|اختر نافذة {app}.
Inicie a música. Esta opção compartilha a tela inteira e o som do sistema.|Play music. This shares your entire screen and system audio.|播放音乐。此选项共享整个屏幕和系统音频。|संगीत चलाएँ। यह पूरी स्क्रीन और सिस्टम ऑडियो शेयर करता है।|Pon música. Esta opción comparte toda la pantalla y el audio del sistema.|شغّل الموسيقى. يشارك هذا الخيار الشاشة بأكملها وصوت النظام.
Selecione a tela que deseja compartilhar.|Select the screen you want to share.|选择要共享的屏幕。|वह स्क्रीन चुनें जिसे शेयर करना है।|Selecciona la pantalla que quieres compartir.|اختر الشاشة التي تريد مشاركتها.
Compartilhar com áudio do sistema|Share with system audio|同时分享系统音频|सिस्टम ऑडियो भी शेयर करें|Compartir también el audio del sistema|مشاركة صوت النظام أيضًا
Guia do {browser}|{browser} Tab|{browser} 标签页|{browser} टैब|Pestaña de {browser}|علامة تبويب {browser}
Janela|Window|窗口|विंडो|Ventana|نافذة
Compartilhar com áudio da guia|Share with tab audio|同时分享标签页音频|टैब का ऑडियो भी शेयर करें|Compartir también el audio de la pestaña|مشاركة صوت علامة التبويب أيضًا
Compartilhar com áudio|Share with Audio|共享音频和画面|ऑडियो के साथ शेयर करें|Compartir con audio|مشاركة مع الصوت
Ative o áudio da aba|Turn on tab audio|开启标签页音频|टैब का ऑडियो चालू करें|Activa el audio de la pestaña|فعّل صوت علامة التبويب
Escolha a aba da música e deixe o áudio ligado.|Choose your music tab and keep audio on.|选择正在播放音乐的标签页，并保持音频开启。|संगीत वाला टैब चुनें और ऑडियो चालू रखें।|Elige la pestaña que reproduce música y deja el audio activado.|اختر علامة التبويب التي تشغّل الموسيقى وأبقِ الصوت مفعّلًا.
Escolher aba|Choose tab|选择标签页|टैब चुनें|Elegir pestaña|اختيار علامة تبويب
Agora não|Not now|暂时不要|अभी नहीं|Ahora no|ليس الآن
Ative o áudio do sistema|Turn on system audio|开启系统音频|सिस्टम ऑडियो चालू करें|Activa el audio del sistema|فعّل صوت النظام
Ligue o áudio e escolha a janela no macOS.|Turn on audio, then choose a window in macOS.|开启音频，然后在 macOS 中选择窗口。|ऑडियो चालू करें, फिर macOS में कोई विंडो चुनें।|Activa el audio y elige una ventana en macOS.|فعّل الصوت، ثم اختر نافذة في macOS.
Ligue o áudio e escolha a tela no macOS.|Turn on audio, then choose a screen in macOS.|开启音频，然后在 macOS 中选择屏幕。|ऑडियो चालू करें, फिर macOS में कोई स्क्रीन चुनें।|Activa el audio y elige una pantalla en macOS.|فعّل الصوت، ثم اختر شاشة في macOS.
Escolher janela|Choose window|选择窗口|विंडो चुनें|Elegir ventana|اختيار نافذة
Escolher tela|Choose screen|选择屏幕|स्क्रीन चुनें|Elegir pantalla|اختيار شاشة
Escolher uma janela|Choose a window|选择一个窗口|कोई विंडो चुनें|Elige una ventana|اختر نافذة
Escolher uma tela|Choose a screen|选择一个屏幕|कोई स्क्रीन चुनें|Elige una pantalla|اختر شاشة
Clique em “{action}” e selecione a janela no macOS.|Click “{action}” and select the window in macOS.|点击“{action}”，然后在 macOS 中选择窗口。|“{action}” पर क्लिक करें और macOS में विंडो चुनें।|Haz clic en «{action}» y selecciona la ventana en macOS.|انقر على «{action}» واختر النافذة في macOS.
Clique em “{action}” e selecione a tela no macOS.|Click “{action}” and select the screen in macOS.|点击“{action}”，然后在 macOS 中选择屏幕。|“{action}” पर क्लिक करें और macOS में स्क्रीन चुनें।|Haz clic en «{action}» y selecciona la pantalla en macOS.|انقر على «{action}» واختر الشاشة في macOS.
Deixe o áudio da aba ligado.|Keep tab audio on.|保持标签页音频开启。|टैब का ऑडियो चालू रखें।|Deja activado el audio de la pestaña.|أبقِ صوت علامة التبويب مفعّلًا.
Minha música|My music|我的音乐|मेरा संगीत|Mi música|موسيقاي
No seletor, clique em “{tab}”.|In the picker, click “{tab}”.|在选择器中点击“{tab}”。|चयन विंडो में “{tab}” पर क्लिक करें।|En el selector, haz clic en «{tab}».|اختر «{tab}» في نافذة المشاركة.
Selecione a aba que está tocando.|Select the tab playing music.|选择正在播放音乐的标签页。|संगीत वाला टैब चुनें।|Elige la pestaña que reproduce música.|اختر علامة التبويب التي تشغّل الموسيقى.
Se a chave de áudio estiver cinza, clique para deixá-la azul.|If the audio switch is gray, click it to turn it blue.|如果音频开关为灰色，点击使其变蓝。|अगर ऑडियो स्विच धूसर है, तो उसे नीला करने के लिए क्लिक करें।|Si el interruptor de audio está gris, haz clic para que se ponga azul.|إذا كان مفتاح الصوت رماديًا، فانقر عليه ليصبح أزرق.
Clique em “{action}” e volte ao PutsPuts.|Click “{action}” and return to PutsPuts.|点击“{action}”，然后返回 PutsPuts。|“{action}” पर क्लिक करके PutsPuts पर लौटें।|Haz clic en «{action}» y vuelve a PutsPuts.|انقر على «{action}» وعد إلى PutsPuts.
Luzes piscantes e movimento rápido|Flashing lights and fast motion|闪光和快速动态|चमकती रोशनी और तेज़ गति|Luces intermitentes y movimiento rápido|أضواء وامضة وحركة سريعة
Todos os visuais|All visuals|全部视觉效果|सभी दृश्य|Todos los efectos visuales|كل المؤثرات المرئية
Sons para relaxar|Relaxing Sound|放松声音|सुकून देने वाली ध्वनियाँ|Sonidos para relajarse|أصوات للاسترخاء
Café|Coffee shop|咖啡馆|कैफ़े|Cafetería|مقهى
Bar|Bar|酒吧|बार|Bar|حانة
Tempestade|Thunderstorm|雷雨|तूफ़ान|Tormenta|عاصفة رعدية
Riacho|Stream|溪流|झरना|Arroyo|جدول ماء
Grilos à noite|Night crickets|夜晚的蟋蟀|रात के झींगुर|Grillos nocturnos|صراصير الليل
Barco|Boat|小船|नाव|Barco|قارب
Trem|Train|火车|ट्रेन|Tren|قطار
Fogueira|Campfire|篝火|अलाव|Hoguera|نار المخيم
Passarinhos|Birdsong|鸟鸣|पक्षियों की चहचहाहट|Canto de pájaros|تغريد الطيور
Escritório|Office|办公室|दफ़्तर|Oficina|مكتب
Ondas do mar|Ocean waves|海浪|समुद्र की लहरें|Olas del mar|أمواج البحر
Sincronizar raios|Sync lightning|同步闪电|बिजली की चमक सिंक करें|Sincronizar rayos|مزامنة البرق
Relativistic Odyssey|Relativistic Odyssey|相对论奥德赛|सापेक्षिक अंतरिक्ष यात्रा|Odisea relativista|رحلة نسبية
Atravesse um cinturão de destroços, mergulhe no plasma e veja a música ecoar em torno de um buraco negro.|Fly through a debris belt, dive into plasma and watch music echo around a black hole.|穿越碎片带，潜入等离子体，观看音乐在黑洞周围回响。|मलबे की पट्टी से गुज़रें, प्लाज़्मा में उतरें और ब्लैक होल के चारों ओर संगीत की गूँज देखें।|Cruza un cinturón de escombros, sumérgete en el plasma y observa cómo la música resuena alrededor de un agujero negro.|اعبر حزام الحطام واغص في البلازما وشاهد صدى الموسيقى حول ثقب أسود.
Travessia · Mundos em movimento|Passage · Worlds in motion|穿行 · 流动的世界|यात्रा · बदलती दुनिया|Travesía · Mundos en movimiento|العبور · عوالم متحركة
Percorra doze paisagens. O viajante passeia, caminha ou corre conforme a intensidade da música. Escolha o ritmo em Filtros ou clique na cena para avançar.|Explore twelve landscapes. The traveler strolls, walks or runs with the intensity of the music. Choose a pace in Filters or click the scene to move on.|穿越十二种景观。旅人会随音乐强弱漫步、行走或奔跑。在滤镜中选择步调，或点击场景前往下一幕。|बारह दृश्यों की यात्रा करें। संगीत की तीव्रता के अनुसार यात्री सैर करता है, चलता है या दौड़ता है। फ़िल्टर में चाल चुनें या आगे बढ़ने के लिए दृश्य पर क्लिक करें।|Recorre doce paisajes. El viajero pasea, camina o corre según la intensidad de la música. Elige el ritmo en Filtros o haz clic en la escena para avanzar.|استكشف اثني عشر منظرًا. يتنزّه المسافر أو يمشي أو يركض حسب شدة الموسيقى. اختر الوتيرة من الفلاتر أو انقر على المشهد للانتقال إلى التالي.
Saturno · Viagem pelos anéis|Saturn · A journey through the rings|土星 · 穿越星环|शनि · वलयों की यात्रा|Saturno · Viaje por los anillos|زحل · رحلة عبر الحلقات
Voe entre fragmentos de gelo e atravesse a divisão de Cassini com um scanner musical e um HUD de voo. Arraste para olhar ao redor e use a roda ou a pinça para ajustar o zoom.|Fly among ice fragments and cross the Cassini Division with a music-reactive scanner and a flight HUD. Drag to look around and scroll or pinch to zoom.|借助随音乐响应的扫描仪和飞行抬头显示器，在冰块之间飞行，穿越卡西尼环缝。拖动环顾四周，滚动滚轮或双指捏合来缩放。|संगीत पर प्रतिक्रिया देने वाले स्कैनर और उड़ान के HUD के साथ बर्फ़ के टुकड़ों के बीच उड़ें और कैसिनी विभाजन पार करें। चारों ओर देखने के लिए खींचें और ज़ूम करने के लिए स्क्रॉल करें या दो उँगलियाँ फैलाएँ या सिकोड़ें।|Vuela entre fragmentos de hielo y cruza la división de Cassini con un escáner que reacciona a la música y un HUD de vuelo. Arrastra para mirar a tu alrededor y usa la rueda o pellizca para ajustar el zoom.|حلّق بين قطع الجليد واعبر فجوة كاسيني باستخدام ماسح يتفاعل مع الموسيقى وشاشة عرض أمامية للطيران. اسحب للنظر حولك ومرّر أو ضمّ إصبعين لتغيير مستوى التكبير.
Expedição|Expedition|探险|अभियान|Expedición|رحلة استكشافية
Viagem|Journey|航程|यात्रा|Viaje|رحلة
Racing Through the Rings|Racing Through the Rings|星环竞速|वलयों के बीच दौड़|Carrera por los anillos|سباق عبر الحلقات
Cassini|Cassini|卡西尼|कैसिनी|Cassini|كاسيني
Plano Cassini|Cassini shot|卡西尼镜头|कैसिनी का दृश्य|Plano de Cassini|لقطة كاسيني
Filme contínuo|Continuous film|连续影片|लगातार फ़िल्म|Película continua|فيلم متواصل
Dáfnis|Daphnis|达佛涅斯|डैफ़्निस|Dafnis|دافنيس
Equinócio em Keeler|Equinox at Keeler|基勒环缝的分点|कीलर अंतराल में विषुव|Equinoccio en Keeler|الاعتدال عند فجوة كيلر
Pandora|Pandora|潘多拉|पैंडोरा|Pandora|باندورا
Prometeu e o anel F|Prometheus and the F ring|普罗米修斯与 F 环|प्रोमेथियस और F वलय|Prometeo y el anillo F|بروميثيوس والحلقة F
Hipérion|Hyperion|许珀里翁|हाइपीरियन|Hiperión|هايبريون
Jatos de Encélado|Enceladus jets|恩克拉多斯的喷流|एन्सेलाडस के जेट|Chorros de Encélado|نفاثات إنسيلادوس
Poeira do anel E|E ring dust|E 环尘埃|E वलय की धूल|Polvo del anillo E|غبار الحلقة E
Ondas de Jano|Janus waves|雅努斯激发的波|जानस की तरंगें|Ondas de Jano|موجات يانوس
Sismologia do anel C|C ring seismology|C 环地震学|C वलय का भूकंप विज्ञान|Sismología del anillo C|علم الزلازل في الحلقة C
Hélice de Blériot|Blériot propeller|布莱里奥螺旋桨结构|ब्लेरियो प्रोपेलर|Hélice de Blériot|بنية بليريو المروحية
Ocultação de Aldebarã|Aldebaran occultation|毕宿五掩星|एल्डेबरान का तारकीय आच्छादन|Ocultación de Aldebarán|احتجاب الدبران
Polo norte|North pole|北极|उत्तरी ध्रुव|Polo norte|القطب الشمالي
A Terra à distância|Earth from afar|遥望地球|दूर से पृथ्वी|La Tierra desde lejos|الأرض من بعيد
Despedida de Encélado|Enceladus farewell|告别恩克拉多斯|एन्सेलाडस को विदाई|Despedida de Encélado|وداع إنسيلادوس
Trânsito sobre Saturno|Transit across Saturn|飞越土星|शनि के सामने से गुज़रना|Tránsito sobre Saturno|عبور أمام زحل
Ondulações dos anéis C e D|C and D ring ripples|C 环和 D 环的涟漪|C और D वलयों में तरंगें|Ondulaciones de los anillos C y D|تموجات الحلقتين C وD
Divisão de Encke|Encke gap|恩克环缝|एन्के अंतराल|División de Encke|فجوة إنكي
Marcas radiais no anel B|B ring spokes|B 环辐条|B वलय की तीलियाँ|Radios del anillo B|الخطوط الشعاعية في الحلقة B
Luz transmitida|Transmitted light|透射光|पारगमित प्रकाश|Luz transmitida|الضوء النافذ
Câmera bruta ISS|Raw ISS camera|ISS 原始相机画面|ISS कैमरे का मूल दृश्य|Cámara ISS sin procesar|صورة كاميرا ISS الخام
Notas da missão|Mission notes|任务注释|मिशन की टिप्पणियाँ|Notas de la misión|ملاحظات المهمة
Desligadas|Off|关闭|बंद|Desactivadas|متوقفة
Legendas|Captions|字幕|कैप्शन|Subtítulos|تسميات توضيحية
Ficha técnica|Technical data|技术数据|तकनीकी विवरण|Ficha técnica|البيانات التقنية
Farol|Headlight|前照灯|हेडलाइट|Faro|المصباح الأمامي
Ligado|On|开启|चालू|Activado|مُشغّل
Drift|Drift|漂流|बहाव|Deriva|انجراف
Ice Rider|Ice Rider|冰上骑手|बर्फ़ का सवार|Jinete del hielo|راكب الجليد
Modo musical|Music mode|音乐模式|संगीत मोड|Modo musical|وضع الموسيقى
Natural|Natural|自然|प्राकृतिक|Natural|طبيعي
Scanner|Scanner|扫描仪|स्कैनर|Escáner|ماسح
Ressonância|Resonance|共振|अनुनाद|Resonancia|رنين
LED Beacons|LED Beacons|LED 信标|एलईडी संकेतक|Balizas LED|منارات LED
Vertex Symphony|Vertex Symphony|顶点交响曲|शीर्षों की सिम्फ़नी|Sinfonía de vértices|سيمفونية الرؤوس
Harmonic Ice|Harmonic Ice|谐振冰|हार्मोनिक बर्फ़|Hielo armónico|جليد توافقي
Rota da expedição|Expedition route|探险路线|अभियान का मार्ग|Ruta de la expedición|مسار الرحلة الاستكشافية
Velocidade nos anéis (m/s)|Ring speed (m/s)|环内速度（米/秒）|वलयों में गति (मी/से)|Velocidad en los anillos (m/s)|السرعة في الحلقات (م/ث)
Controle de velocidade|Speed control|速度控制|गति नियंत्रण|Control de velocidad|التحكم في السرعة
Manual|Manual|手动|मैनुअल|Manual|يدوي
Energia da música|Music energy|音乐能量|संगीत की ऊर्जा|Energía de la música|طاقة الموسيقى
Veículo|Vehicle|飞行器|यान|Vehículo|مركبة
Explorer|Explorer|探索者|एक्सप्लोरर|Explorer|إكسبلورر
Racing|Racing|竞速|रेसिंग|Racing|سباق
Livre|Free|自由|मुक्त|Libre|حرّة
Perseguição|Chase|追逐|पीछा|Persecución|مطاردة
Embarcada|Onboard|机载|यान पर|A bordo|على متن المركبة
Minimalista|Minimal|极简|न्यूनतम|Minimalista|مبسّط
Unidades|Units|单位|इकाइयाँ|Unidades|الوحدات
Automáticas|Automatic|自动|स्वचालित|Automáticas|تلقائية
Métricas|Metric|公制|मीट्रिक|Métricas|مترية
Imperiais|Imperial|英制|इंपीरियल|Imperiales|إمبراطورية
Fragmentos|Fragments|碎片|टुकड़े|Fragmentos|شظايا
Insano|Insane|疯狂|बेतहाशा|Insano|جنوني
Observação|Observation|观测|अवलोकन|Observación|رصد
Nave|Spacecraft|飞船|अंतरिक्षयान|Nave|مركبة فضائية
Varredura musical|Music-reactive scans|随音乐扫描|संगीत पर प्रतिक्रिया देने वाले स्कैन|Escaneos al ritmo de la música|عمليات مسح تتفاعل مع الموسيقى
Dobra espacial|Warp|曲速飞行|वॉर्प|Salto de curvatura|طيّ الفضاء
Alvos|Targets|目标|लक्ष्य|Objetivos|أهداف
Desligado|Off|关闭|बंद|Desactivado|متوقف
Contextual|Contextual|按情境显示|संदर्भ के अनुसार|Contextual|حسب السياق
Completo|Full|完整|पूरा|Completo|كامل
Rota|Route|路线|मार्ग|Ruta|مسار
Viagem automática|Automated journey|自动航行|स्वचालित यात्रा|Viaje automático|رحلة تلقائية
Voo pelos anéis|Ring flight|穿越星环|वलयों के बीच उड़ान|Vuelo por los anillos|تحليق عبر الحلقات
Órbita polar|Polar orbit|极地轨道|ध्रुवीय कक्षा|Órbita polar|مدار قطبي
Rasante polar|Polar skim|极地掠飞|ध्रुवीय निम्न उड़ान|Vuelo rasante polar|تحليق منخفض قطبي
Grande tempestade|Great storm|大风暴|विशाल तूफ़ान|Gran tormenta|العاصفة الكبرى
Escudo da câmera|Camera shield|相机护盾|कैमरा ढाल|Escudo de cámara|درع الكاميرا
Luas|Moons|卫星|उपग्रह|Lunas|أقمار
Câmera da nave|Spacecraft camera|飞船视角|अंतरिक्षयान का कैमरा|Cámara de la nave|كاميرا المركبة الفضائية
Acompanhamento externo|External follow camera|外部跟随视角|बाहरी फ़ॉलो कैमरा|Seguimiento externo|كاميرا تتبّع خارجية
Estilo de voo|Flight style|飞行风格|उड़ान की शैली|Estilo de vuelo|أسلوب الطيران
Contemplativa|Contemplative|静观|शांत अवलोकन|Contemplativo|تأمّلي
Exploração|Exploration|探索|अन्वेषण|Exploración|استكشاف
Cinematográfica|Cinematic|电影感|सिनेमाई|Cinematográfica|سينمائية
Iluminação|Lighting|照明|रोशनी|Iluminación|الإضاءة
Naturalista|Naturalistic|自然写实|प्राकृतिक|Naturalista|طبيعية
Alto contraste|High contrast|高对比度|उच्च कंट्रास्ट|Alto contraste|تباين عالٍ
Alta|High|高|उच्च|Alta|عالية
Extrema|Extreme|极高|अत्यधिक|Extrema|قصوى
Poeira de gelo|Ice dust|冰尘|बर्फ़ की धूल|Polvo de hielo|غبار جليدي
Névoa nos anéis|Ring haze|星环薄雾|वलयों की धुंध|Bruma en los anillos|ضباب الحلقات
Detalhe do gelo|Ice detail|冰块细节|बर्फ़ का विवरण|Detalle del hielo|تفاصيل الجليد
Alto|High|高|उच्च|Alto|عالٍ
Estilo da varredura|Scan style|扫描风格|स्कैन की शैली|Estilo de escaneo|أسلوب المسح
Sutil|Subtle|柔和|हल्का|Sutil|خفيف
Adaptativo|Adaptive|自适应|अनुकूली|Adaptativo|متكيّف
Eventos distantes|Distant events|远处事件|सुदूर घटनाएँ|Eventos lejanos|أحداث بعيدة
Raros|Rare|罕见|दुर्लभ|Raros|نادرة
Ocasionais|Occasional|偶尔|कभी-कभार|Ocasionales|عرضية
Frequentes|Frequent|频繁|बार-बार|Frecuentes|متكررة
Event Horizon|Event Horizon|事件视界|घटना क्षितिज|Horizonte de sucesos|أفق الحدث
Accretion Storm|Accretion Storm|吸积风暴|अभिवृद्धि तूफ़ान|Tormenta de acreción|عاصفة التراكم
Tidal Graveyard|Tidal Graveyard|潮汐墓地|ज्वारीय मलबा|Cementerio de mareas|مقبرة المد والجزر
Photon Echoes|Photon Echoes|光子回声|फ़ोटॉन की गूँज|Ecos de fotones|أصداء الفوتونات
Visor de voo|Flight visor|飞行显示器|उड़ान डिस्प्ले|Visor de vuelo|شاشة الطيران
Alerta pulsante|Pulsing warning|脉冲警报|स्पंदित चेतावनी|Alerta pulsante|تنبيه نابض
Visão em aceleração|Acceleration vision effects|加速视觉效果|त्वरण के दृश्य प्रभाव|Visión bajo aceleración|تأثيرات الرؤية أثناء التسارع
Filtro óptico|Optical filter|光学滤镜|ऑप्टिकल फ़िल्टर|Filtro óptico|مرشح بصري
Rasante no horizonte|Horizon skim|掠过视界|क्षितिज के पास उड़ान|Vuelo rasante al horizonte|تحليق بمحاذاة الأفق
Queda além do horizonte|Fall beyond the horizon|坠入视界之外|क्षितिज के पार गिरना|Caída más allá del horizonte|السقوط وراء الأفق
Dilatação do tempo|Time dilation|时间膨胀|समय का फैलाव|Dilatación del tiempo|تمدد الزمن
Desligada|Off|关闭|बंद|Desactivada|متوقفة
Ligada|On|开启|चालू|Activada|مفعلة
Com relógios|With clocks|显示时钟|घड़ियों के साथ|Con relojes|مع الساعات
Juno · Órbita polar|Juno · Polar orbit|朱诺 · 极轨道|जूनो · ध्रुवीय कक्षा|Juno · Órbita polar|جونو · مدار قطبي
Ergosphere|Ergosphere|能层|एर्गोस्फ़ीयर|Ergosfera|الغلاف الإرغوي
Qualidade|Quality|质量|गुणवत्ता|Calidad|الجودة
Low|Low|低|कम|Baja|منخفضة
Medium|Medium|中|मध्यम|Media|متوسطة
High|High|高|उच्च|Alta|عالية
Ultra|Ultra|超高|अति उच्च|Ultra|فائقة
Cinematic|Cinematic|电影级|सिनेमाई|Cinemática|سينمائية
Resolução interna|Internal resolution|内部渲染分辨率|आंतरिक रिज़ॉल्यूशन|Resolución interna|الدقة الداخلية
Resolução dinâmica|Dynamic resolution|动态分辨率|डायनेमिक रिज़ॉल्यूशन|Resolución dinámica|الدقة الديناميكية
Precisão das trajetórias|Ray integration accuracy|光线积分精度|किरण गणना की सटीकता|Precisión de las trayectorias|دقة مسارات الضوء
Amostras por espessura|Samples per disk thickness|每层盘厚采样数|डिस्क की मोटाई में नमूने|Muestras por grosor del disco|عينات عبر سمك القرص
Destroços|Debris|碎片|मलबा|Escombros|الحطام
Turbulência|Turbulence|湍流|विक्षोभ|Turbulencia|الاضطراب
Precisão do anel|Photon ring accuracy|光子环精度|फ़ोटॉन वलय की सटीकता|Precisión del anillo de fotones|دقة حلقة الفوتونات
Acumulação temporal|Temporal accumulation|时间累积|समय के साथ संचयन|Acumulación temporal|التراكم الزمني
Astigmatismo|Astigmatism|散光|दृष्टिवैषम्य|Astigmatismo|اللابؤرية
Retenção de brilho|Afterglow|余辉|प्रकाश अवशेष|Persistencia del brillo|توهج متبقٍ
Rastro de movimento|Motion blur|运动模糊|मोशन ब्लर|Desenfoque de movimiento|ضبابية الحركة
Tremor nas batidas|Beat shake|节拍震动|ताल पर कंपन|Vibración al ritmo|اهتزاز الإيقاع
Distorção musical do disco|Music-driven disk distortion|音乐驱动的吸积盘扭曲|संगीत से डिस्क का विकृत होना|Distorsión musical del disco|تشوه القرص مع الموسيقى
Explosões|Explosions|爆炸|विस्फोट|Explosiones|انفجارات
Velocidade da câmera|Camera speed|相机速度|कैमरे की गति|Velocidad de la cámara|سرعة الكاميرا
Rotação do buraco negro|Black hole spin|黑洞自旋|ब्लैक होल का घूर्णन|Giro del agujero negro|دوران الثقب الأسود
Carga elétrica|Electric charge|电荷|विद्युत आवेश|Carga eléctrica|الشحنة الكهربائية
Campo magnético|Magnetic field|磁场|चुंबकीय क्षेत्र|Campo magnético|المجال المغناطيسي
Inverta o sentido da rotação para mudar a assimetria da sombra.|Reverse the spin direction to change the shadow's asymmetry.|反转自旋方向以改变阴影的不对称性。|छाया की असममिति बदलने के लिए घूर्णन की दिशा उलटें।|Invierte el sentido del giro para cambiar la asimetría de la sombra.|اعكس اتجاه الدوران لتغيير عدم تماثل الظل.
A carga reduz a sombra. A rotação e a carga dividem um limite comum.|Charge reduces the shadow. Spin and charge share a common limit.|电荷会缩小阴影。自旋和电荷共享一个上限。|आवेश छाया को छोटा करता है। घूर्णन और आवेश की एक साझा सीमा है।|La carga reduce la sombra. El giro y la carga comparten un límite común.|تقلل الشحنة حجم الظل. يشترك الدوران والشحنة في حد واحد.
O campo organiza o plasma em filamentos e concentra os jatos polares.|The field organizes plasma into filaments and concentrates the polar jets.|磁场将等离子体排列成丝状并使极向喷流更集中。|चुंबकीय क्षेत्र प्लाज़्मा को तंतुओं में व्यवस्थित करता है और ध्रुवीय जेट को केंद्रित करता है।|El campo organiza el plasma en filamentos y concentra los chorros polares.|ينظم المجال البلازما في خيوط ويركز النفاثات القطبية.
Espessura do disco|Disk thickness|盘厚度|डिस्क की मोटाई|Grosor del disco|سمك القرص
Temperatura|Temperature|温度|तापमान|Temperatura|درجة الحرارة
Ecos gravitacionais|Gravitational echoes|引力回声|गुरुत्वीय गूँज|Ecos gravitacionales|أصداء الجاذبية
Sincronizar ecos|Sync echoes|同步回声|गूँज सिंक करें|Sincronizar ecos|مزامنة الأصداء
Jatos polares|Polar jets|极向喷流|ध्रुवीय जेट|Chorros polares|النفاثات القطبية
Grão|Film grain|胶片颗粒|फ़िल्म ग्रेन|Grano de película|حبيبات الفيلم
Shader · Distrito neon|Shader · Neon district|着色器 · 霓虹街区|शेडर · नीयन इलाका|Shader · Distrito de neón|تظليل · حي النيون
Viagem entre prédios e letreiros de neon refletidos no asfalto molhado.|Travel past buildings and neon signs reflected on wet pavement.|穿行于楼宇之间，霓虹招牌倒映在湿漉漉的路面上。|इमारतों और गीली सड़क पर झलकते नीयन संकेतों के बीच सफ़र करें।|Viaja entre edificios y letreros de neón reflejados en el asfalto mojado.|تجوّل بين المباني ولافتات النيون المنعكسة على الأسفلت المبلل.
Shader · Ruínas em trânsito|Shader · Ruins in motion|着色器 · 流动的废墟|शेडर · गतिमान खंडहर|Shader · Ruinas en tránsito|تظليل · أطلال متحركة
Sobrevoe uma cidade em ruínas com tráfego ao ritmo da música.|Fly over a ruined city as traffic moves to the beat.|飞越城市废墟，车流随音乐节奏移动。|खंडहरों के ऊपर उड़ें और गाड़ियों को संगीत की ताल पर चलते देखें।|Sobrevuela una ciudad en ruinas con tráfico al ritmo de la música.|حلّق فوق مدينة مدمرة تتحرك فيها السيارات على إيقاع الموسيقى.
Shader · Aurora|Shader · Northern lights|着色器 · 极光|शेडर · ध्रुवीय ज्योति|Shader · Aurora boreal|تظليل · الشفق القطبي
Cortinas de luz ondulam no céu com as frequências da música.|Curtains of light ripple across the sky with the music’s frequencies.|光幕随音乐频率在天空中起伏。|संगीत की आवृत्तियों के साथ आसमान में रोशनी के पर्दे लहराते हैं।|Cortinas de luz ondulan en el cielo con las frecuencias de la música.|تتموج ستائر الضوء في السماء مع ترددات الموسيقى.
Cortina de luz|Light curtain|光幕|प्रकाश का पर्दा|Cortina de luz|ستارة ضوئية
Shader · Nuvens|Shader · Clouds|着色器 · 云层|शेडर · बादल|Shader · Nubes|تظليل · غيوم
Camadas de nuvens se movem com o vento, iluminadas pelo sol.|Sunlit layers of clouds drift in the wind.|阳光照亮层层随风飘动的云。|धूप में चमकती बादलों की परतें हवा के साथ बहती हैं।|Capas de nubes iluminadas por el sol se mueven con el viento.|تتحرك طبقات السحب المضاءة بالشمس مع الريح.
Shader · Ondas de veludo|Shader · Velvet waves|着色器 · 丝绒波浪|शेडर · मखमली लहरें|Shader · Ondas de terciopelo|تظليل · أمواج مخملية
Uma trama de sofá em veludo ondula com a música. Clique para trocar a paleta.|Velvet upholstery ripples with the music. Click to change the palette.|沙发的丝绒面料随音乐起伏。点击切换配色。|सोफ़े का मखमली कपड़ा संगीत के साथ लहराता है। रंग बदलने के लिए क्लिक करें।|El terciopelo del sofá ondula con la música. Haz clic para cambiar la paleta.|يتموج قماش الأريكة المخملي مع الموسيقى. انقر لتغيير لوحة الألوان.
Shader · Túnel de prismas|Shader · Prism tunnel|着色器 · 棱镜隧道|शेडर · प्रिज़्म सुरंग|Shader · Túnel de prismas|تظليل · نفق الموشورات
Viagem por um túnel que guarda o histórico do espectro musical.|Travel through a tunnel that preserves the music’s spectral history.|穿过记录音乐频谱变化的隧道。|संगीत के स्पेक्ट्रम का इतिहास सँजोने वाली सुरंग से गुज़रें।|Viaja por un túnel que conserva el historial del espectro musical.|سافر عبر نفق يحتفظ بسجل طيف الموسيقى.
Shader · Braseiro experimental|Shader · Experimental brazier|着色器 · 实验火盆|शेडर · प्रायोगिक अँगीठी|Shader · Brasero experimental|تظليل · مجمرة تجريبية
Simulação de fogo musical na GPU.|GPU simulation of fire reacting to music.|用 GPU 模拟随音乐变化的火焰。|GPU पर संगीत से बदलती आग का सिमुलेशन।|Simulación de fuego musical en la GPU.|محاكاة نار تتفاعل مع الموسيقى على معالج الرسومات.
Shader · FFT Playground|Shader · FFT Playground|着色器 · FFT 实验场|शेडर · FFT प्रयोगशाला|Shader · Laboratorio FFT|تظليل · مختبر FFT
Uma linha branca sobre fundo preto mostra o espectro ao vivo. Ponto de partida para editar seu próprio shader.|A white line on black shows the live spectrum. Start here to edit your own shader.|黑底白线显示实时频谱。从这里开始编辑自己的着色器。|काली पृष्ठभूमि पर सफ़ेद रेखा लाइव स्पेक्ट्रम दिखाती है। अपना शेडर यहीं से संपादित करें।|Una línea blanca sobre fondo negro muestra el espectro en vivo. Empieza aquí a editar tu propio shader.|يعرض خط أبيض على خلفية سوداء الطيف المباشر. ابدأ هنا لتعديل التظليل الخاص بك.
Brilhantes|Bright|明亮|चमकीले|Brillantes|ساطعة
Cores e movimentos intensos|Bold colors and motion|强烈的色彩和动态|तेज़ रंग और गति|Colores y movimientos intensos|ألوان وحركات قوية
Importar .milk|Import .milk|导入 .milk|.milk इम्पोर्ट करें|Importar .milk|استيراد ‎.milk
Arraste presets do MilkDrop aqui pra salvar neste navegador.|Drop MilkDrop presets here to save them in this browser.|把 MilkDrop 预设拖到这里，即可保存在此浏览器中。|MilkDrop प्रीसेट को इस ब्राउज़र में सहेजने के लिए यहाँ खींचकर छोड़ें।|Arrastra aquí tus presets de MilkDrop para guardarlos en este navegador.|اسحب إعدادات MilkDrop المسبقة إلى هنا لحفظها في هذا المتصفح.
Salvos em Meus presets: {count}|Saved to My presets: {count}|已保存到“我的预设”：{count}|मेरे प्रीसेट में सहेजे गए: {count}|Guardados en Mis presets: {count}|تم الحفظ في إعداداتي المسبقة: {count}
Já na biblioteca: {count}|Already in your library: {count}|已在库中：{count}|लाइब्रेरी में पहले से मौजूद: {count}|Ya en la biblioteca: {count}|موجودة في المكتبة مسبقًا: {count}
Sem espaço neste navegador. Os presets anteriores foram mantidos.|This browser is out of storage. Your existing presets are safe.|此浏览器的存储空间已满。原有预设已保留。|इस ब्राउज़र में जगह नहीं है। आपके पुराने प्रीसेट सुरक्षित हैं।|No queda espacio en este navegador. Se han conservado tus presets anteriores.|لا توجد مساحة كافية في هذا المتصفح. احتفظنا بالإعدادات المسبقة السابقة.
Não foi possível salvar os presets neste navegador.|Couldn’t save the presets in this browser.|无法在此浏览器中保存预设。|इस ब्राउज़र में प्रीसेट सहेजे नहीं जा सके।|No se pudieron guardar los presets en este navegador.|تعذّر حفظ الإعدادات المسبقة في هذا المتصفح.
Posso importar meus presets do MilkDrop?|Can I import my MilkDrop presets?|我能导入自己的 MilkDrop 预设吗？|क्या मैं अपने MilkDrop प्रीसेट इम्पोर्ट कर सकता हूँ?|¿Puedo importar mis presets de MilkDrop?|هل يمكنني استيراد إعدادات MilkDrop المسبقة الخاصة بي؟
Sim! Arraste um ou mais arquivos .milk pro visual ou pra biblioteca. Se preferir, toque em “Importar .milk” e escolha os arquivos.|Yes! Drag one or more .milk files onto the visual or into the library. You can also tap “Import .milk” and choose the files.|可以！将一个或多个 .milk 文件拖到视觉效果上或库中。也可以点按“导入 .milk”并选择文件。|हाँ! एक या एक से ज़्यादा .milk फ़ाइलें विज़ुअल या लाइब्रेरी में खींचकर छोड़ें। आप “.milk इम्पोर्ट करें” पर टैप करके भी फ़ाइलें चुन सकते हैं।|¡Sí! Arrastra uno o varios archivos .milk al visual o a la biblioteca. También puedes tocar «Importar .milk» y elegir los archivos.|نعم! اسحب ملف ‎.milk واحدًا أو أكثر إلى المؤثر أو المكتبة. يمكنك أيضًا الضغط على «استيراد ‎.milk» واختيار الملفات.
O PutsPuts salva os visuais neste navegador. Quando voltar, abra a biblioteca e escolha “Meus presets” ou “MilkDrop”. Guarde os arquivos originais pra usar em outro aparelho ou recuperar os visuais se limpar os dados do site.|PutsPuts saves the visuals in this browser. Next time, open the library and choose “My presets” or “MilkDrop”. Keep the original files to use on another device or restore your visuals after clearing site data.|PutsPuts 会在此浏览器中保存视觉效果。下次打开库，选择“我的预设”或“MilkDrop”即可找到。请保留原文件，以便在其他设备上使用或清除网站数据后恢复。|PutsPuts इस ब्राउज़र में आपके विज़ुअल सहेजता है। अगली बार लाइब्रेरी खोलें और “मेरे प्रीसेट” या “MilkDrop” चुनें। मूल फ़ाइलें संभालकर रखें ताकि दूसरे डिवाइस पर उनका इस्तेमाल कर सकें या साइट का डेटा मिटाने के बाद फिर से इम्पोर्ट कर सकें।|PutsPuts guarda los visuales en este navegador. Cuando vuelvas, abre la biblioteca y elige «Mis presets» o «MilkDrop». Conserva los archivos originales para usarlos en otro dispositivo o recuperar los visuales si borras los datos del sitio.|يحفظ PutsPuts المؤثرات في هذا المتصفح. عند العودة، افتح المكتبة واختر «إعداداتي المسبقة» أو «MilkDrop». احتفظ بالملفات الأصلية لاستخدامها على جهاز آخر أو لاستعادة المؤثرات إذا مسحت بيانات الموقع.
Solte aqui sua música ou presets .milk|Drop music or .milk presets here|将音乐或 .milk 预设拖到这里|संगीत या .milk प्रीसेट यहाँ छोड़ें|Suelta aquí música o presets .milk|أفلت الموسيقى أو ملفات .milk هنا
Movimentos suaves|Gentle motion|柔和动态|धीमी गति|Movimientos suaves|حركة هادئة
Modo visual|Visual mode|视觉模式|दृश्य मोड|Modo visual|الوضع المرئي
Cores|Colors|颜色|रंग|Colores|الألوان
Chama|Flame|火焰|लौ|Llama|لهب
Fluxo|Flow|流动|प्रवाह|Flujo|التدفق
Fundo|Backdrop|背景|पृष्ठभूमि|Fondo|الخلفية
Relevo baixo|Low relief|浅浮雕|कम उभार|Relieve bajo|بروز منخفض
Paralaxe|Parallax|视差|लंबन|Paralaje|اختلاف المنظر
Fita infinita|Infinity ribbon|无穷丝带|अनंत फ़ीता|Cinta infinita|شريط اللانهاية
Quatro lâminas|Four blades|四叶片|चार पंख|Cuatro aspas|أربع شفرات
Nove lâminas|Nine blades|九叶片|नौ पंख|Nueve aspas|تسع شفرات
Chama baixa|Low flame|低火焰|धीमी लौ|Llama baja|لهب منخفض
Incandescência|Heat glow|热辉光|ताप की चमक|Incandescencia|توهج حراري
Nove bandas|Nine bands|九频段|नौ बैंड|Nueve bandas|تسعة نطاقات
Medidores espelhados|Mirrored meters|镜像电平表|प्रतिबिंबित मीटर|Medidores en espejo|مقاييس معكوسة
Eclipse|Eclipse|日食|ग्रहण|Eclipse|كسوف
Shader · Arrays|Shader · Arrays|着色器 · 阵列|शेडर · ऐरे|Shader · Matrices|مؤثر · مصفوفات
Íris|Iris|光圈|आइरिस|Iris|قزحية
Cópias por camada|Copies per layer|每层副本|प्रति परत प्रतियाँ|Copias por capa|نسخ لكل طبقة
Íris de vidro com doze camadas de lâminas e giro em cascata.|A glass iris with twelve layers of blades and cascading rotation.|十二层叶片依次旋转的玻璃光圈。|बारह परतों वाली घूमती काँच की पंखुड़ियाँ।|Iris de vidrio con doce capas de láminas y giro en cascada.|قزحية زجاجية باثنتي عشرة طبقة من الشفرات تدور بالتتابع.
Shader · Raios|Shader · Lightning|着色器 · 闪电|शेडर · बिजली|Shader · Rayos|مؤثر · البرق
Combine o céu, a chuva e as descargas sobre o lago. O céu dinâmico reage aos picos da música.|Mix sky, rain and lightning over the lake. Dynamic sky responds to musical peaks.|自由搭配湖上的天空、雨和闪电。动态天空随音乐峰值变化。|झील के ऊपर आकाश, बारिश और बिजली मिलाएँ। गतिशील आकाश संगीत के शिखरों पर प्रतिक्रिया देता है।|Combina cielo, lluvia y rayos sobre el lago. El cielo dinámico reacciona a los picos de la música.|امزج السماء والمطر والبرق فوق البحيرة. تتفاعل السماء المتحركة مع ذروات الموسيقى.
Nuvens|Clouds|云层|बादल|Nubes|غيوم
Pôr do sol|Sunset|日落|सूर्यास्त|Atardecer|غروب الشمس
Synthwave|Synthwave|合成波|सिंथवेव|Synthwave|سينث ويف
Aurora boreal|Northern lights|北极光|ध्रुवीय ज्योति|Aurora boreal|الشفق القطبي
Chuva|Rain|雨|बारिश|Lluvia|مطر
Raios|Bolts|闪电|बिजली|Rayos|صواعق
Clarões|Flashes|闪光|चमक|Destellos|ومضات
Céu dinâmico|Dynamic sky|动态天空|गतिशील आकाश|Cielo dinámico|سماء متحركة
Revoada|Flock|鸟群|पक्षियों का झुंड|Bandada|سرب طيور
Movimento da paisagem|Landscape motion|景观移动|दृश्य की गति|Movimiento del paisaje|حركة المشهد
Velocidade da descarga|Bolt speed|闪电速度|बिजली की गति|Velocidad del rayo|سرعة البرق
Sensibilidade dos raios|Lightning sensitivity|闪电灵敏度|बिजली की संवेदनशीलता|Sensibilidad de los rayos|حساسية البرق
Intensidade do clarão|Flash intensity|闪光强度|चमक की तीव्रता|Intensidad del destello|شدة الوميض
Densidade da chuva|Rain density|降雨密度|बारिश का घनत्व|Densidad de lluvia|كثافة المطر
Nível de chuva|Rain intensity|降雨强度|बारिश की तीव्रता|Intensidad de lluvia|شدة المطر
Garoa|Drizzle|毛毛雨|बूंदाबांदी|Llovizna|رذاذ
Chuva forte|Heavy rain|大雨|तेज़ बारिश|Lluvia fuerte|مطر غزير
Variante|Variant|变体|प्रकार|Variante|النسخة
Histórico longo|Long history|长历史|लंबा इतिहास|Historial largo|سجل طويل
Faixas alternadas|Alternating bands|交替频带|बारी-बारी के बैंड|Bandas alternas|نطاقات متناوبة
Espectro em espelho|Mirrored spectrum|镜像频谱|दर्पण स्पेक्ट्रम|Espectro reflejado|طيف معكوس
Linha dupla|Double line|双线|दोहरी रेखा|Línea doble|خط مزدوج
Halo largo|Wide halo|宽光晕|चौड़ा प्रभामंडल|Halo amplio|هالة عريضة
Traço fino|Fine stroke|细线条|पतली रेखा|Trazo fino|خط رفيع
Rastros de luz|Light trails|光迹|प्रकाश पथ|Rastros de luz|آثار ضوئية
Veios finos|Fine veins|细脉络|बारीक शिराएँ|Vetas finas|عروق دقيقة
Lavagem forte|Heavy wash|浓重晕染|गहरी रंग-धुलाई|Aguada intensa|غسلة لونية كثيفة
Fissuras largas|Wide cracks|宽裂纹|चौड़ी दरारें|Grietas anchas|شقوق عريضة
Rosácea de seis eixos|Six-axis rosette|六轴玫瑰纹|छह-अक्षीय गुलाब आकृति|Roseta de seis ejes|وردة بستة محاور
Vitral de doze eixos|Twelve-axis stained glass|十二轴彩窗|बारह-अक्षीय रंगीन काँच|Vitral de doce ejes|زجاج معشق باثني عشر محورًا
Leque de cinco eixos|Five-axis fan|五轴扇形|पाँच-अक्षीय पंखा|Abanico de cinco ejes|مروحة بخمسة محاور
Flor de lótus|Lotus flower|莲花|कमल का फूल|Flor de loto|زهرة اللوتس
Estrela de oito pontas|Eight-pointed star|八角星|आठ नोकों वाला तारा|Estrella de ocho puntas|نجمة ثمانية الرؤوس
Rosácea de doze eixos|Twelve-axis rosette|十二轴玫瑰纹|बारह-अक्षीय गुलाब आकृति|Roseta de doce ejes|وردة باثني عشر محورًا
Filigrana|Filigree|花丝纹|जालीदार नक्काशी|Filigrana|زخرفة دقيقة
Pulso radial|Radial pulse|径向脉冲|रेडियल स्पंदन|Pulso radial|نبض شعاعي
Pétalas alternadas|Alternating petals|交替花瓣|बारी-बारी की पंखुड़ियाँ|Pétalos alternos|بتلات متناوبة
Losango cortante|Sharp diamond|锐角菱形|नुकीला समचतुर्भुज|Rombo afilado|معين حاد
Sem refração|No refraction|无折射|बिना अपवर्तन|Sin refracción|بلا انكسار
Sem colar|No collar|无外环|बिना बाहरी वलय|Sin anillo exterior|بلا حلقة خارجية
Contornos luminosos|Glowing outlines|发光轮廓|चमकती रूपरेखाएँ|Contornos luminosos|حدود مضيئة
Maré horizontal|Horizontal tide|横向潮汐|क्षैतिज ज्वार|Marea horizontal|مد أفقي
Câmara pulsante|Pulsing chamber|脉动腔室|स्पंदित कक्ष|Cámara pulsante|حجرة نابضة
Fios duplos|Double threads|双股丝线|दोहरी डोरियाँ|Hilos dobles|خيوط مزدوجة
Rastro cromático|Chromatic trail|色彩拖尾|रंगीन पथ|Rastro cromático|أثر لوني
Luz de borda|Edge lighting|边缘光|किनारे की रोशनी|Luz de borde|إضاءة الحواف
Multigiro|Multi-spin|多重旋转|बहु घुमाव|Giro múltiple|دوران متعدد
Dois rotores|Two rotors|双转子|दो रोटर|Dos rotores|دواران
Rotores livres|Free rotors|自由转子|मुक्त रोटर|Rotores libres|دوارات حرة
Gotas de tinta|Paint drops|颜料滴|रंग की बूँदें|Gotas de pintura|قطرات طلاء
Convecção nas bordas|Edge convection|边缘对流|किनारे का संवहन|Convección en los bordes|حمل حراري عند الحواف
Graves dominantes|Bass emphasis|低频主导|बास प्रधान|Graves dominantes|جهير بارز
Médios dominantes|Midrange emphasis|中频主导|मध्यम आवृत्ति प्रधान|Medios dominantes|ترددات وسطى بارزة
Agudos dominantes|Treble emphasis|高频主导|उच्च आवृत्ति प्रधान|Agudos dominantes|ترددات عالية بارزة
Convolução larga|Wide convolution|宽卷曲|चौड़ी कुंडली|Convolución amplia|التفاف واسع
Convolução cerrada|Tight convolution|紧密卷曲|कसी कुंडली|Convolución cerrada|التفاف ضيق
Mais riscos|More streaks|更多划痕|अधिक धारियाँ|Más trazos|خطوط أكثر
Menos riscos|Fewer streaks|更少划痕|कम धारियाँ|Menos trazos|خطوط أقل
Mistura fria|Cool mix|冷色混合|ठंडा मिश्रण|Mezcla fría|مزيج بارد
Mistura quente|Warm mix|暖色混合|गर्म मिश्रण|Mezcla cálida|مزيج دافئ
Malha longa|Long mesh|长网格|लंबी जाली|Malla larga|شبكة طويلة
Malha espelhada infinita|Infinite mirrored mesh|无限镜像网格|अनंत प्रतिबिंबित जाली|Malla espejada infinita|شبكة معكوسة لا نهائية
Barras altas|Tall bars|高柱|ऊँचे बार|Barras altas|أعمدة طويلة
Costura de picos|Peak stitching|峰值缝线|शिखर सिलाई|Costura de picos|غرز القمم
Rosa bordada|Embroidered rose|刺绣玫瑰|कढ़ाई का गुलाब|Rosa bordada|وردة مطرزة
Jardim bordado|Embroidered garden|刺绣花园|कढ़ाई का बगीचा|Jardín bordado|حديقة مطرزة
Rosácea bordada|Embroidered rosette|刺绣花饰|कढ़ाई का गुलाबाकार|Roseta bordada|وردة زخرفية مطرزة
Linha arco-íris|Rainbow thread|彩虹绣线|इंद्रधनुषी धागा|Hilo arcoíris|خيط قوس قزح
Contorno contrastante|Contrasting outline|对比轮廓|विपरीत रंग की रूपरेखा|Contorno de contraste|حد متباين
Linha grossa|Thick thread|粗线|मोटा धागा|Hilo grueso|خيط سميك
Linha fina|Fine thread|细线|बारीक धागा|Hilo fino|خيط رفيع
Câmera lenta|Slow motion|慢动作|धीमी गति|Cámara lenta|حركة بطيئة
Aliasing estroboscópico|Stroboscopic aliasing|频闪混叠|स्ट्रोबोस्कोपिक एलियासिंग|Aliasing estroboscópico|تراكب ومضي
Amplitude alta|High amplitude|高振幅|उच्च आयाम|Amplitud alta|سعة عالية
Traço rítmico|Rhythmic stroke|节奏笔触|लयबद्ध रेखा|Trazo rítmico|خط إيقاعي
Caneta flutuante|Floating pen|浮动笔|तैरती कलम|Pluma flotante|قلم عائم
Traço em espiral|Spiral stroke|螺旋笔触|सर्पिल रेखा|Trazo en espiral|خط حلزوني
Inimigos|Enemies|敌人|दुश्मन|Enemigos|أعداء
Aliados|Allies|盟友|सहयोगी|Aliados|حلفاء
Explosões|Explosions|爆炸|विस्फोट|Explosiones|انفجارات
HUD|HUD|抬头显示|एचयूडी|HUD|شاشة عرض أمامية
Parede musical|Music wall|音乐墙|संगीत दीवार|Pared musical|جدار موسيقي
Túnel de íris|Iris tunnel|虹膜隧道|आइरिस सुरंग|Túnel de iris|نفق القزحية
Túnel sólido|Solid tunnel|实体隧道|ठोस सुरंग|Túnel sólido|نفق صلب
Projeção cilíndrica|Cylindrical projection|圆柱投影|बेलनाकार प्रक्षेपण|Proyección cilíndrica|إسقاط أسطواني
Projeção esférica|Spherical projection|球面投影|गोलीय प्रक्षेपण|Proyección esférica|إسقاط كروي
CRT intenso|Intense CRT|强烈显像管效果|तीव्र सीआरटी|CRT intenso|أنبوب أشعة مكثف
Fósforo neon|Neon phosphor|霓虹荧光粉|नियॉन फॉस्फर|Fósforo neón|فوسفور نيون
Fósforo âmbar|Amber phosphor|琥珀色荧光粉|अंबर फॉस्फर|Fósforo ámbar|فوسفور كهرماني
Barras contínuas|Continuous bars|连续柱|सतत बार|Barras continuas|أعمدة متصلة
Neon ultravioleta|Ultraviolet neon|紫外霓虹|पराबैंगनी नियॉन|Neón ultravioleta|نيون فوق بنفسجي
Neon ácido|Acid neon|酸性霓虹|एसिड नियॉन|Neón ácido|نيون حامضي
Neon magenta|Magenta neon|洋红霓虹|मैजेंटा नियॉन|Neón magenta|نيون أرجواني
Geometria dinâmica|Dynamic geometry|动态几何|गतिशील ज्यामिति|Geometría dinámica|هندسة متغيرة
Losangos|Diamonds|菱形|समचतुर्भुज|Rombos|معينات
Fluxo sobre o vidro|Flow across glass|玻璃上的流动|काँच पर प्रवाह|Flujo sobre el vidrio|تدفق فوق الزجاج
Caústicas intensas|Intense caustics|强烈焦散|तीव्र प्रकाश संकेंद्रण|Cáusticas intensas|بؤر ضوئية قوية
Fundo prismático|Prismatic background|棱镜背景|प्रिज़्मीय पृष्ठभूमि|Fondo prismático|خلفية منشورية
Mapa cíclico|Wraparound map|循环地图|चक्रीय मानचित्र|Mapa cíclico|خريطة دورية
Estrelas em movimento|Moving stars|移动星星|चलते तारे|Estrellas en movimiento|نجوم متحركة
Radar Beep|Radar Beep|雷达哔声|रडार बीप|Pitido de radar|نبضة رادار
Reiniciar desenho|Reset drawing|重置绘图|चित्र फिर शुरू करें|Reiniciar dibujo|إعادة الرسم
Velocidade do preenchimento|Fill speed|填充速度|भरने की गति|Velocidad de relleno|سرعة التعبئة
Janelas|Windows|窗口|खिड़कियाँ|Ventanas|نوافذ
Percurso|Route|路线|मार्ग|Recorrido|مسار
Faixa de frequência|Frequency range|频段|आवृत्ति बैंड|Banda de frecuencia|نطاق التردد
Convolução|Convolution|卷曲|कुंडली|Convolución|التفاف
Densidade dos riscos|Streak density|划痕密度|धारियों का घनत्व|Densidad de trazos|كثافة الخطوط
Mistura de cores|Color mix|混色|रंग मिश्रण|Mezcla de colores|مزج الألوان
Movimento dos rotores|Rotor movement|转子运动|रोटर की गति|Movimiento de rotores|حركة الدوارات
Jardim curvo|Curved garden|弯曲花园|घुमावदार बगीचा|Jardín curvo|حديقة منحنية
Espiral contínua|Continuous spiral|连续螺旋|सतत सर्पिल|Espiral continua|حلزون متصل
Anéis pulsantes|Pulsing rings|脉动环|स्पंदित वलय|Anillos pulsantes|حلقات نابضة
Cisalhamento radial|Radial shear|径向剪切|रेडियल कर्तन|Cizallamiento radial|قص شعاعي
Varredura na fumaça|Smoke scan|烟雾扫描|धुएँ की स्कैनिंग|Barrido en humo|مسح الدخان
Leque azul|Blue fan|蓝色扇形|नीला पंखा|Abanico azul|مروحة زرقاء
Movimento do laser|Laser motion|激光运动|लेज़र की गति|Movimiento del láser|حركة الليزر
Eixos do laser|Laser axes|激光运动轴|लेज़र के अक्ष|Ejes del láser|محاور الليزر
Vertical|Vertical|垂直|लंबवत|Vertical|رأسي
Horizontal|Horizontal|水平|क्षैतिज|Horizontal|أفقي
Spin|Spin|旋转|घुमाव|Giro|دوران
Sobe e desce a projeção. Combine com os outros eixos se quiser.|Moves the projection up and down. Combine it with other axes if you like.|让投影上下移动。也可以与其他轴自由组合。|प्रक्षेपण को ऊपर और नीचे ले जाता है। चाहें तो इसे दूसरे अक्षों के साथ मिलाएँ।|Mueve la proyección hacia arriba y abajo. Puedes combinarlo con los otros ejes.|يحرك الإسقاط لأعلى ولأسفل. يمكنك دمجه مع المحاور الأخرى.
Desloca a projeção de um lado para o outro.|Moves the projection from side to side.|让投影左右移动。|प्रक्षेपण को दाएँ-बाएँ ले जाता है।|Mueve la proyección de un lado a otro.|يحرك الإسقاط من جانب إلى آخر.
Gira a projeção inteira em torno do próprio centro.|Rotates the whole projection around its center.|使整个投影绕自身中心旋转。|पूरे प्रक्षेपण को उसके केंद्र के चारों ओर घुमाता है।|Gira toda la proyección alrededor de su centro.|يدير الإسقاط بالكامل حول مركزه.
Fluxo musical|Musical flow|音乐律动|संगीत का प्रवाह|Flujo musical|تدفق موسيقي
Vai e vem|Back and forth|往返|आगे-पीछे|Vaivén|ذهاب وإياب
Passos no grave|Bass steps|低音步进|बास पर कदम|Pasos con los graves|خطوات الجهير
Liveness|Liveness|活跃度|जीवंतता|Dinamismo|الحيوية
Polígonos|Polygons|多边形|बहुभुज|Polígonos|مضلعات
Balanço|Sway|摇摆|झूलना|Balanceo|تمايل
Giro suave|Gentle spin|轻柔旋转|हल्का घुमाव|Giro suave|دوران هادئ
Dança livre|Free dance|自由舞动|मुक्त नृत्य|Baile libre|رقص حر
Pisca-pisca|Flashing|闪烁|चमक|Destellos|وميض
Pulso no grave|Bass pulse|低音脉冲|बास की धड़कन|Pulso de graves|نبض الجهير
Pisca no tempo|Beat flash|节拍闪烁|ताल पर चमक|Destello al ritmo|وميض مع الإيقاع
Lasers móveis|Moving lasers|移动激光|चलती लेज़र|Láseres móviles|ليزر متحرك
Super vivo|Extra vivid|超鲜艳|अत्यंत जीवंत|Muy vívido|شديد الحيوية
Rosácea facetada|Faceted rosette|多面花饰|बहुफलकीय गुलाबाकार|Roseta facetada|وردة متعددة الأوجه
Coroa fria|Cool crown|冷色冠|शीतल मुकुट|Corona fría|تاج بارد
Torção espectral|Spectral twist|光谱扭曲|स्पेक्ट्रल घुमाव|Torsión espectral|التواء طيفي
Bungee Jump|Bungee Jump|蹦极|बंजी जंप|Salto bungee|قفز بالحبل المطاطي
Rastro longo|Long trail|长拖尾|लंबा निशान|Rastro largo|أثر طويل
Anéis por oitava|Octave rings|八度环|सप्तक वलय|Anillos por octava|حلقات الأوكتاف
Mapa de ataques|Attack map|瞬态地图|आघात मानचित्र|Mapa de ataques|خريطة النبضات
Persistência longa|Long persistence|长余辉|लंबी चमक|Persistencia larga|استمرار طويل
Anéis de impacto|Impact rings|冲击环|प्रभाव वलय|Anillos de impacto|حلقات الصدى
Enquadramento|Framing|取景|फ्रेमिंग|Encuadre|التأطير
Preencher tela|Fill screen|填满屏幕|स्क्रीन भरें|Llenar pantalla|ملء الشاشة
Radar inteiro|Full radar|完整雷达|पूरा रडार|Radar completo|الرادار بالكامل
Destacar picos|Highlight peaks|突出峰值|शिखर दिखाएँ|Resaltar picos|إبراز القمم
Cores por frequência|Frequency colors|频率配色|आवृत्ति के रंग|Colores por frecuencia|ألوان حسب التردد
Pulso da câmera|Camera pulse|镜头脉冲|कैमरा पल्स|Pulso de cámara|نبض الكاميرا
Pulso da tela|Screen pulse|屏幕脉冲|स्क्रीन पल्स|Pulso de pantalla|نبض الشاشة
Ocultar alvos|Hide targets|隐藏目标|लक्ष्य छिपाएँ|Ocultar objetivos|إخفاء الأهداف
Só graves|Bass only|仅低音|केवल बास|Solo graves|الجهير فقط
Sem bipes|Mute bleeps|静音提示音|बीप बंद|Silenciar pitidos|كتم الصفير
Modo do radar|Radar mode|雷达模式|रडार मोड|Modo de radar|وضع الرادار
Efeitos do radar|Radar effects|雷达效果|रडार प्रभाव|Efectos del radar|تأثيرات الرادار
Efeitos|Effects|效果|प्रभाव|Efectos|المؤثرات
Modelo|Model|模型|मॉडल|Modelo|النموذج
Modo Zen|Zen Mode|禅意模式|ज़ेन मोड|Modo Zen|وضع الهدوء
All|All|全部|सभी|Todos|الكل
Cancelar|Cancel|取消|रद्द करें|Cancelar|إلغاء
Abrir em All|Open in All|在全部模式中打开|सभी में खोलें|Abrir en Todos|فتح في وضع الكل
Mudar para All?|Switch to All?|切换至全部模式？|सभी पर जाएँ?|¿Cambiar a Todos?|التبديل إلى الكل؟
Mudar para All|Switch to All|切换至全部模式|सभी पर जाएँ|Cambiar a Todos|التبديل إلى الكل
Os efeitos visuais podem ser mais intensos. Cores piscantes e movimentos rápidos podem causar desconforto visual.|Visual effects may be more intense. Flashing colors and fast motion may cause visual discomfort.|视觉效果可能更强烈。闪烁的色彩和快速移动可能引起视觉不适。|दृश्य प्रभाव अधिक तीव्र हो सकते हैं। चमकते रंग और तेज़ गति आँखों में असुविधा पैदा कर सकते हैं।|Los efectos pueden ser más intensos. Los colores parpadeantes y los movimientos rápidos pueden causar molestias visuales.|قد تكون التأثيرات أشد وقد تسبب الألوان الوامضة والحركة السريعة انزعاجًا بصريًا.
Este visual está fora do Zen Mode. Pode ter movimentos frenéticos e cores piscantes que causam desconforto visual.|This visual is outside Zen Mode. Rapid motion and flashing colors may cause visual discomfort.|此视觉效果不在禅意模式内。快速运动和闪烁的色彩可能引起视觉不适。|यह दृश्य ज़ेन मोड में नहीं है। तेज़ गति और चमकते रंग आँखों में असुविधा पैदा कर सकते हैं।|Este visual no está en modo Zen. El movimiento rápido y los colores parpadeantes pueden causar molestias visuales.|هذا المؤثر خارج وضع الهدوء وقد تسبب الحركة السريعة والألوان الوامضة انزعاجًا بصريًا.
Variação|Variation|变体|रूपांतर|Variación|تنويع
Restaurar variação|Reset variation|重置变体|रूपांतर रीसेट करें|Restablecer variación|إعادة ضبط التنويع
Editor de código do preset|Preset code editor|预设代码编辑器|प्रीसेट कोड संपादक|Editor de código del preset|محرر شفرة الإعداد
áudio|audio|音频|ऑडियो|audio|الصوت
estado|state|状态|स्थिति|estado|الحالة
laboratório|lab|实验室|लैब|laboratorio|المختبر
grupo FFT|FFT band|FFT 频段|FFT बैंड|banda FFT|نطاق FFT
Instância p5.js|p5.js instance|p5.js 实例|p5.js इंस्टेंस|Instancia de p5.js|مثيل p5.js
Dados de áudio e FFT|Audio and FFT data|音频与 FFT 数据|ऑडियो और FFT डेटा|Datos de audio y FFT|بيانات الصوت وFFT
Estado persistente entre frames|State preserved between frames|帧之间保留的状态|फ़्रेमों के बीच बनी रहने वाली स्थिति|Estado que se conserva entre fotogramas|حالة تبقى محفوظة بين الإطارات
amplitude(valor) · compressão visual 0…1 (linear, raiz ou log)|amplitude(value) · visual compression 0…1 (linear, root, or log)|amplitude(值) · 视觉压缩 0…1（线性、平方根或对数）|amplitude(मान) · दृश्य संपीड़न 0…1 (रैखिक, वर्गमूल या लघुगणक)|amplitude(valor) · compresión visual 0…1 (lineal, raíz o logarítmica)|amplitude(القيمة) · ضغط بصري 0…1 (خطي أو جذر تربيعي أو لوغاريتمي)
visualLevel(db) · converte dB para a curva escolhida, 0…1|visualLevel(db) · maps dB to the selected curve, 0…1|visualLevel(db) · 将分贝映射到所选曲线，0…1|visualLevel(db) · dB को चुने हुए वक्र पर मैप करता है, 0…1|visualLevel(db) · convierte los dB según la curva elegida, 0…1|visualLevel(db) · يحوّل الديسيبل حسب المنحنى المختار، 0…1
Características globais para detectar viradas de nível e timbre|Overall features for detecting changes in level and timbre|用于检测音量和音色变化的整体特征|स्तर और स्वर-रंग में बदलाव पहचानने की समग्र विशेषताएँ|Características globales para detectar cambios de nivel y timbre|خصائص عامة لاكتشاف تغيرات المستوى والطابع الصوتي
Bandas do perfil atual (nomes pelo limite inferior em Hz) · db/level/attack/hit|Bands in the current profile (named by lower limit in Hz) · db/level/attack/hit|当前配置的频段（按下限频率 Hz 命名）· db/level/attack/hit|वर्तमान प्रोफ़ाइल के बैंड (नाम Hz में निचली सीमा पर आधारित) · db/level/attack/hit|Bandas del perfil actual (nombradas por su límite inferior en Hz) · db/level/attack/hit|نطاقات الملف الحالي (تُسمى حسب الحد الأدنى بالهرتز) · db/level/attack/hit
Graves · 20–250 Hz · 0…1|Bass · 20–250 Hz · 0…1|低频 · 20–250 Hz · 0…1|बास · 20–250 Hz · 0…1|Graves · 20–250 Hz · 0…1|الترددات المنخفضة · 20–250 Hz · 0…1
Médios · 250–4000 Hz · 0…1|Mids · 250–4000 Hz · 0…1|中频 · 250–4000 Hz · 0…1|मध्य आवृत्तियाँ · 250–4000 Hz · 0…1|Medios · 250–4000 Hz · 0…1|الترددات المتوسطة · 250–4000 Hz · 0…1
Agudos · 4000–16000 Hz · 0…1|Treble · 4000–16000 Hz · 0…1|高频 · 4000–16000 Hz · 0…1|ऊँची आवृत्तियाँ · 4000–16000 Hz · 0…1|Agudos · 4000–16000 Hz · 0…1|الترددات العالية · 4000–16000 Hz · 0…1
Amplitude RMS|RMS amplitude|均方根振幅|RMS आयाम|Amplitud RMS|السعة الفعالة (RMS)
Float32Array · bins da FFT · 0…1|Float32Array · FFT bins · 0…1|Float32Array · FFT 频点 · 0…1|Float32Array · FFT बिन · 0…1|Float32Array · intervalos de la FFT · 0…1|Float32Array · خانات FFT · 0…1
Float32Array · amostras · -1…1|Float32Array · samples · -1…1|Float32Array · 采样值 · -1…1|Float32Array · सैंपल · -1…1|Float32Array · muestras · -1…1|Float32Array · عينات · -1…1
energy(hzInicial, hzFinal) · média de uma banda|energy(startHz, endHz) · band average|energy(起始频率, 结束频率) · 频段平均值|energy(शुरुआतीHz, अंतिमHz) · बैंड का औसत|energy(hzInicial, hzFinal) · promedio de una banda|energy(هرتز البداية، هرتز النهاية) · متوسط النطاق
Tempo em segundos|Time in seconds|时间（秒）|सेकंड में समय|Tiempo en segundos|الوقت بالثواني
Segundos por frame|Seconds per frame|每帧秒数|प्रति फ़्रेम सेकंड|Segundos por fotograma|الثواني لكل إطار
Largura de cada bin em Hz|Width of each FFT bin in Hz|每个 FFT 频点的带宽（Hz）|हर FFT बिन की चौड़ाई Hz में|Ancho de cada intervalo FFT en Hz|عرض كل خانة FFT بالهرتز
Taxa de amostragem em Hz|Sample rate in Hz|采样率（Hz）|सैंपल दर Hz में|Frecuencia de muestreo en Hz|معدل أخذ العينات بالهرتز
Arquivo maior que 5 MB: {name}|File exceeds 5 MB: {name}|文件超过 5 MB：{name}|फ़ाइल 5 MB से बड़ी है: {name}|El archivo supera los 5 MB: {name}|يتجاوز حجم الملف 5 ميغابايت: {name}
Visual indisponível|Visual unavailable|视觉效果不可用|दृश्य उपलब्ध नहीं है|Visual no disponible|المؤثر غير متاح
Meus presets · somente neste navegador|My presets · this browser only|我的预设 · 仅此浏览器|मेरे प्रीसेट · सिर्फ़ इसी ब्राउज़र में|Mis presets · solo en este navegador|إعداداتي · في هذا المتصفح فقط
Meu preset|My preset|我的预设|मेरा प्रीसेट|Mi preset|إعدادي
Meu shader|My shader|我的着色器|मेरा शेडर|Mi shader|برنامج التظليل الخاص بي
Nenhum arquivo de áudio encontrado.|No audio files found.|找不到音频文件。|ऑडियो फ़ाइल नहीं मिली।|No se encontraron archivos de audio.|لم يتم العثور على ملفات صوت.
Sua lista chegou ao fim.|End of playlist.|播放列表已结束。|प्लेलिस्ट समाप्त।|Fin de la lista.|انتهت قائمة التشغيل.
O motor de áudio não foi iniciado.|Audio engine did not start.|音频引擎未启动。|ऑडियो इंजन शुरू नहीं हुआ।|El motor de audio no se inició.|لم يبدأ محرك الصوت.
Falha ao carregar p5.js. Tente novamente.|Could not load p5.js. Try again.|无法加载 p5.js，请重试。|p5.js लोड नहीं हुआ। फिर कोशिश करें।|No se pudo cargar p5.js. Inténtalo de nuevo.|تعذّر تحميل p5.js. أعد المحاولة.
WebGL 2 indisponível.|WebGL 2 unavailable.|WebGL 2 不可用。|WebGL 2 उपलब्ध नहीं है।|WebGL 2 no disponible.|WebGL 2 غير متاح.
Ajuste os controles e salve o shader na sua biblioteca.|Adjust the controls and save the shader to your library.|调整控件并将着色器保存到库中。|नियंत्रण बदलें और शेडर लाइब्रेरी में सहेजें।|Ajusta los controles y guarda el shader en tu biblioteca.|اضبط عناصر التحكم واحفظ برنامج التظليل في مكتبتك.
Caleidoscópio · pintura sonora|Kaleidoscope · Sound painting|万花筒 · 声音绘画|बहुरूपदर्शी · ध्वनि चित्रकारी|Caleidoscopio · Pintura sonora|مشكال · الرسم بالصوت
O espectro desenha os traços, e a música alterna pinceladas e efeitos nos espelhos. S muda os eixos e C limpa a tinta.|The spectrum draws the strokes, and the music alternates brushstrokes and mirror effects. S changes the axes and C clears the paint.|频谱绘制线条，音乐让笔触和镜面效果交替变化。S 切换轴，C 清除颜料。|स्पेक्ट्रम रेखाएँ बनाता है और संगीत ब्रश के निशानों और प्रतिबिंब के प्रभावों को बदलता है। S अक्ष बदलता है और C रंग साफ़ करता है।|El espectro dibuja los trazos y la música alterna pinceladas y efectos en los espejos. S cambia los ejes y C borra la pintura.|يرسم الطيف الخطوط، وتبدّل الموسيقى ضربات الفرشاة وتأثيرات المرايا. يغيّر S المحاور ويمسح C الطلاء.
A mandala se transforma suavemente entre oito espelhos líquidos e doze pétalas, acompanhando a música.|The mandala smoothly transforms between eight liquid mirrors and twelve petals, accompanying the music.|伴随着音乐，曼陀罗在八面液体镜子和十二片花瓣之间平稳变换。|संगीत के साथ मंडल आठ तरल दर्पणों और बारह पंखुड़ियों के बीच आसानी से बदल जाता है।|El mandala se transforma suavemente entre ocho espejos líquidos y doce pétalos, acompañando la música.|تتحول الماندالا بسلاسة بين ثماني مرايا سائلة واثنتي عشرة بتلة، مصاحبة للموسيقى.
Ondas largas em tons de couro, com dobras locais que respondem a faixas diferentes da música.|Broad leather-toned waves with local folds that respond to different frequency bands in the music.|宽阔的皮革色波浪上，局部褶皱随音乐的不同频段变化。|चमड़े जैसे रंगों की चौड़ी लहरों में स्थानीय सिलवटें संगीत के अलग-अलग आवृत्ति बैंड पर प्रतिक्रिया देती हैं।|Ondas anchas de tonos cuero, con pliegues locales que responden a distintas bandas de frecuencia de la música.|أمواج عريضة بألوان الجلد، تتغير طياتها المحلية مع نطاقات التردد المختلفة في الموسيقى.
Adaptação musical inspirada no Substrate de Jared Tarbell e baseada no código original. A música move as fissuras, que renascem ao encontrar outra fissura ou atingir uma borda. Clique para recomeçar.|Musical adaptation inspired by Jared Tarbell's Substrate and based on the original code. Music moves the fissures, which are reborn when finding another fissure or reaching an edge. Click to start over.|受 Jared Tarbell 的 Substrate 启发并基于原始代码的音乐改编。音乐移动裂缝，当找到另一个裂缝或到达边缘时，裂缝就会重生。单击重新开始。|जेरेड तारबेल के सबस्ट्रेट से प्रेरित और मूल कोड पर आधारित संगीत रूपांतरण। संगीत उन दरारों को हिलाता है, जो दूसरी दरार ढूंढ़ने या किसी किनारे पर पहुंचने पर पुनर्जन्म लेती हैं। दोबारा शुरू करने के लिए क्लिक करें.|Adaptación musical inspirada en Substrate de Jared Tarbell y basada en el código original. La música mueve las fisuras, que renacen al encontrar otra fisura o alcanzar un borde. Haga clic para empezar de nuevo.|التكيف الموسيقي مستوحى من الركيزة لجاريد تاربيل ويستند إلى الكود الأصلي. تحرك الموسيقى الشقوق التي تولد من جديد عند العثور على شق آخر أو الوصول إلى الحافة. انقر للبدء من جديد.
Anéis de tinta branca se abrem e fecham em simetrias harmônicas sobre fundo preto.|Rings of white paint open and close in harmonic symmetry on a black background.|白色油漆环在黑色背景上以和谐对称的方式打开和关闭。|सफेद रंग के छल्ले काले पृष्ठभूमि पर हार्मोनिक समरूपता में खुलते और बंद होते हैं।|Anillos de pintura blanca se abren y cierran en simetría armónica sobre un fondo negro.|حلقات من الطلاء الأبيض تفتح وتغلق بتناسق متناغم على خلفية سوداء.
Traços brancos empilhados sobre fundo preto, com picos que respondem às frequências da música.|White lines stacked on a black background, with peaks that respond to the frequencies of the music.|白线堆叠在黑色背景上，其峰值响应音乐的频率。|काली पृष्ठभूमि पर सफ़ेद रेखाएँ, चोटियों के साथ जो संगीत की आवृत्तियों पर प्रतिक्रिया करती हैं।|Líneas blancas apiladas sobre un fondo negro, con picos que responden a las frecuencias de la música.|خطوط بيضاء مكدسة على خلفية سوداء، ذات قمم تستجيب لترددات الموسيقى.
Violão deitado, seis cordas excitadas pelo áudio. Passe o mouse pressionado sobre as cordas para dedilhar.|A guitar lies flat, its six strings set vibrating by the audio. Hold down the mouse button and move across the strings to strum.|平放的吉他的六根琴弦随音频振动。按住鼠标键并划过琴弦即可拨弦。|गिटार सपाट रखा है और ऑडियो से उसके छह तार बजते हैं। माउस बटन दबाकर तारों पर घुमाएँ और उन्हें झंकारें।|Una guitarra acostada vibra con el audio en sus seis cuerdas. Mantén pulsado el botón del ratón y deslízalo sobre las cuerdas para rasguearlas.|تستقر غيتارة أفقيًا وتهتز أوتارها الستة مع الصوت. اضغط زر الفأرة باستمرار وحرّك المؤشر فوق الأوتار لعزفها.
A caneta vai e volta sobre o papel. Os traços antigos somem aos poucos. Frequência e amplitude desenham os arcos. P pausa o traço e C limpa o papel.|The pen moves back and forth over the paper texture covering the stage. Earlier strokes stay in place and slowly fade. Frequency and amplitude draw the arcs. P pauses the stroke and C clears it.|笔在覆盖舞台的纸张纹理上来回移动。先前的笔迹留在原处并慢慢淡去。频率和振幅绘制弧线。P 暂停描线，C 清除笔迹。|मंच पर कागज़ की बनावट पर कलम आगे-पीछे चलती है। पुराने निशान वहीं रहते हैं और धीरे-धीरे मिटते हैं। आवृत्ति और आयाम चाप बनाते हैं। P रेखांकन रोकता है और C निशान मिटाता है।|La pluma va y viene sobre la textura de papel del escenario. Los trazos anteriores permanecen y se desvanecen lentamente. La frecuencia y la amplitud dibujan los arcos. P pausa el trazo y C lo borra.|يتحرك القلم ذهابًا وإيابًا على نسيج الورق الذي يغطي المسرح. تبقى الخطوط السابقة في مكانها وتتلاشى ببطء. يرسم التردد والسعة الأقواس. يوقف P الرسم مؤقتًا ويمسح C الخطوط.
Uma linha por faixa, com centro e tamanho em Perlin. O rastro gira e se expande aos poucos enquanto desaparece atrás do traço novo.|One line per frequency band, with its center and size shaped by Perlin noise. The trail slowly rotates and expands as it fades behind the newest stroke.|每个频段对应一条线，中心和大小由 Perlin 噪声塑造。轨迹缓慢旋转并扩展，在最新笔迹后方逐渐淡去。|हर आवृत्ति बैंड की एक रेखा है, जिसका केंद्र और आकार पर्लिन नॉइज़ से बनता है। निशान धीरे-धीरे घूमता और फैलता है तथा नई रेखा के पीछे मिटता जाता है।|Una línea por banda de frecuencia, con el centro y el tamaño definidos por el ruido de Perlin. El rastro gira y se expande poco a poco mientras se desvanece tras el trazo nuevo.|خط لكل نطاق تردد، ويشكّل ضجيج بيرلين مركزه وحجمه. يدور الأثر ويتمدد تدريجيًا بينما يتلاشى خلف أحدث خط.
Tecido retro de chevrons entrelaçados, fios e cores de estofado. Ondulações suaves e reflexos passam pelos fios; clique troca a paleta.|Vintage fabric with interwoven chevrons, threads and upholstery colors. Gentle ripples and reflections move along the threads. Click to change the palette.|复古面料由交织的 V 形纹、线纤维和软垫配色组成。柔和的涟漪和倒影沿线移动。单击切换配色。|पुराने अंदाज़ के कपड़े में बुने हुए शेवरॉन, धागे और असबाब के रंग हैं। हल्की लहरें और प्रतिबिंब धागों पर चलते हैं। रंग बदलने के लिए क्लिक करें।|Tela retro con chevrones entretejidos, hilos y colores de tapicería. Suaves ondas y reflejos recorren los hilos. Haz clic para cambiar la paleta.|قماش عتيق بزخارف متعرجة متشابكة وخيوط وألوان تنجيد. تتحرك تموجات وانعكاسات لطيفة على طول الخيوط. انقر لتغيير لوحة الألوان.
A agulha costura os picos da música em fileiras de tecido, com cor por frequência, tensão e fio solto. Clique começa outro pano.|The needle stitches musical peaks into rows of fabric, with colors by frequency, thread tension and loose strands. Click to start a new piece of fabric.|针将音乐的峰值缝成一排排织物，颜色随频率变化，并呈现线的张力和松散线头。单击开始一块新布。|सुई संगीत की चोटियों को कपड़े की पंक्तियों में सिलती है। आवृत्ति के अनुसार रंग, धागे का तनाव और ढीले रेशे दिखते हैं। नया कपड़ा शुरू करने के लिए क्लिक करें।|La aguja cose los picos de la música en filas de tela, con colores según la frecuencia, tensión e hilos sueltos. Haz clic para empezar otra pieza de tela.|تخيط الإبرة قمم الموسيقى في صفوف من القماش، بألوان حسب التردد وشدّ الخيط وأطرافه المتدلية. انقر لبدء قطعة قماش جديدة.
Bordado · bastidor musical|Embroidery · musical hoop|刺绣 · 音乐绣绷|कढ़ाई · संगीत का घेरा|Bordado · bastidor musical|تطريز · طوق موسيقي
Linhas costuram um desenho botânico conectado ao longo de minutos. Cada faixa de áudio tem seu ponto e sua cor. Clique troca o pano.|Threads stitch a connected botanical design over several minutes. Each audio band has its own stitch and color. Click to change the fabric.|线在数分钟内缝出连贯的植物图案。每个音频频段都有自己的针法和颜色。单击更换布料。|धागे कई मिनट में जुड़ा हुआ वनस्पति डिज़ाइन सिलते हैं। हर ऑडियो बैंड का अपना टाँका और रंग है। कपड़ा बदलने के लिए क्लिक करें।|Los hilos cosen un diseño botánico continuo a lo largo de varios minutos. Cada banda de audio tiene su puntada y su color. Haz clic para cambiar la tela.|تخيط الخيوط تصميمًا نباتيًا متصلًا على مدى دقائق. لكل نطاق صوتي غرزة ولون خاصان به. انقر لتغيير القماش.
Ruby · visuais para cães|Ruby · visuals for dogs|Ruby · 狗狗视觉|Ruby · कुत्तों के लिए दृश्य|Ruby · visuales para perros|Ruby · مشاهد للكلاب
Passarinhos cruzam o fundo devagar e formiguinhas passam em fila. De vez em quando, um passarinho leva uma bolinha no bico. Clique para lançar o próximo brinquedo.|Little birds drift across the background while ants march in a line. Occasionally a bird carries a ball in its beak. Click to launch the next toy.|小鸟缓缓飞过背景，蚂蚁排队前行。偶尔有一只小鸟嘴里叼着球。单击发射下一个玩具。|छोटे पक्षी धीरे-धीरे पृष्ठभूमि में उड़ते हैं और चींटियाँ कतार में चलती हैं। कभी-कभी कोई पक्षी चोंच में गेंद ले जाता है। अगला खिलौना चलाने के लिए क्लिक करें।|Los pájaros cruzan lentamente el fondo y las hormigas marchan en fila. A veces un pájaro lleva una pelota en el pico. Haz clic para lanzar el siguiente juguete.|تعبر الطيور الصغيرة الخلفية ببطء وتسير النملات في صف. أحيانًا يحمل طائر كرة صغيرة في منقاره. انقر لإطلاق اللعبة التالية.
Analisador fluorescente verde, com fósforo luminoso e reflexos na grade junto das barras acesas.|Green fluorescent analyzer, with luminous phosphor and reflections on the grid next to the lit bars.|绿色荧光分析仪，带有发光磷光体，并在亮条旁边的网格上反射。|हरा फ्लोरोसेंट विश्लेषक, चमकदार फॉस्फोर और जली हुई पट्टियों के बगल में ग्रिड पर प्रतिबिंब के साथ।|Analizador fluorescente de color verde, con fósforo luminoso y reflejos en la rejilla junto a las barras iluminadas.|محلل فلوري أخضر، مع فوسفور مضيء وانعكاسات على الشبكة بجوار القضبان المضاءة.
Matriz fluorescente âmbar de 104 × 36 pontos, relógio e halos locais sobre a grade escura.|104 × 36 dot amber fluorescent matrix, clock, and local halos over dark grid.|104 × 36 点琥珀色荧光矩阵、时钟和暗网格上的局部光晕。|104 × 36 डॉट एम्बर फ्लोरोसेंट मैट्रिक्स, घड़ी, और डार्क ग्रिड पर स्थानीय हेलो।|Matriz fluorescente ámbar de 104 × 36 puntos, reloj y halos locales sobre una cuadrícula oscura.|104 × 36 نقطة مصفوفة الفلورسنت العنبر والساعة والهالات المحلية على الشبكة المظلمة.
Campo amplo de interferência com duas fontes, waveform no relevo e vinheta suave; clique move a fonte e W alterna linhas/pontos.|A broad interference field with two sources, a waveform in the relief and a soft vignette. Click to move the source; W switches between lines and dots.|宽阔的双源干涉场，起伏表面带有波形，边缘有柔和暗角。单击移动声源；W 切换线条和圆点。|दो स्रोतों वाला विस्तृत व्यतिकरण क्षेत्र, उभरी सतह पर तरंग और हल्का विगनेट। स्रोत को खिसकाने के लिए क्लिक करें। W रेखाओं और बिंदुओं के बीच बदलता है।|Un amplio campo de interferencia con dos fuentes, una onda en el relieve y un viñeteado suave. Haz clic para mover la fuente y pulsa W para alternar líneas y puntos.|مجال تداخل واسع بمصدرين وموجة على السطح البارز وتعتيم لطيف عند الحواف. انقر لتحريك المصدر، ويبدّل W بين الخطوط والنقاط.
Shader · Grade de pressão|Shader · Pressure grid|着色器 · 压力网格|शेडर · दबाव ग्रिड|Shader · Rejilla de presión|تظليل · شبكة الضغط
Graves curvam o piso e o teto. Cada coluna acende com uma frequência, dos graves no centro aos agudos nas bordas.|Bass bends the floor and ceiling. Each column lights up at a different frequency, from lows in the center to highs at the edges.|低音使地板和天花板弯曲。每列随不同频率亮起，从中心的低音到边缘的高音。|बास से फ़र्श और छत मुड़ते हैं। हर स्तंभ अलग आवृत्ति पर चमकता है, बीच में बास और किनारों पर ऊँचे सुर।|Los graves curvan el suelo y el techo. Cada columna se ilumina con una frecuencia, desde los graves en el centro hasta los agudos en los bordes.|تقوّس النغمات المنخفضة الأرضية والسقف. يضيء كل عمود بتردد مختلف، من المنخفض في الوسط إلى العالي عند الحواف.
Shader · Órbita espectral|Shader · Spectral orbit|着色器 · 频谱轨道|शेडर · स्पेक्ट्रम कक्षा|Shader · Órbita espectral|تظليل · مدار طيفي
Um anel inclinado com 160 barras. Os graves expandem o núcleo e os agudos desenham as pontas.|An inclined ring with 160 bars. Bass expands the core and treble draws out the edges.|具有 160 个条的倾斜环。低音扩展核心，高音拉出边缘。|160 छड़ों वाली एक झुकी हुई अंगूठी। बास कोर का विस्तार करता है और ट्रेबल किनारों को बाहर खींचता है।|Un anillo inclinado con 160 barras. Los graves expanden el núcleo y los agudos resaltan los bordes.|حلقة مائلة بها 160 بار. يقوم الجهير بتوسيع القلب ويسحب الصوت الثلاثي الحواف.
Shader · Planos de som|Shader · Sound planes|着色器 · 声音平面|शेडर · ध्वनि की परतें|Shader · Planos de sonido|تظليل · مستويات الصوت
Doze lâminas em perspectiva. Cada plano mostra uma faixa do espectro, dos graves à frente aos agudos ao fundo.|Twelve layers in perspective. Each shows a frequency band, from bass in front to treble in the back.|十二个透视排列的平面。每层显示一个频段，从前方的低音到后方的高音。|गहराई में सजी बारह परतें। हर परत एक आवृत्ति बैंड दिखाती है, आगे बास और पीछे ऊँचे सुर।|Doce láminas en perspectiva. Cada plano muestra una banda del espectro, desde los graves delante hasta los agudos al fondo.|اثنتا عشرة طبقة متتابعة في العمق. تعرض كل طبقة نطاقًا من الترددات، من النغمات المنخفضة في الأمام إلى العالية في الخلف.
Shader · Corrente de fósforo|Shader · Phosphor current|着色器 · 磷光流|शेडर · फ़ॉस्फ़र धारा|Shader · Corriente de fósforo|تظليل · تيار فسفوري
Pontos de fósforo percorrem anéis deformados. Graves alargam as células e agudos acendem os pontos.|Glowing phosphor dots trace distorted rings. Bass widens the cells and treble makes the dots glow.|荧光点沿变形的圆环流动。低音使网格变宽，高音点亮光点。|फ़ॉस्फ़र के चमकते बिंदु विकृत छल्लों में घूमते हैं। बास खानों को चौड़ा करता है और ऊँचे स्वर बिंदुओं को चमकाते हैं।|Los puntos de fósforo recorren anillos deformados. Los graves ensanchan las celdas y los agudos iluminan los puntos.|تسير نقاط فسفورية على حلقات مشوّهة. توسّع الترددات المنخفضة الخلايا وتضيء الترددات العالية النقاط.
Shader · Estuário elétrico|Shader · Electric estuary|着色器 · 电光河口|शेडर · विद्युत मुहाना|Shader · Estuario eléctrico|تظليل · مصب كهربائي
Duas margens de malha triangular seguem um horizonte sinuoso. Graves levantam a malha e agudos iluminam seus nós.|Two triangular mesh banks follow a sinuous horizon. Bass lifts the mesh and treble illuminates its knots.|两个三角形网状堤岸沿着蜿蜒的地平线延伸。低音提升了网格，高音照亮了它的结。|दो त्रिकोणीय जाल बैंक एक घुमावदार क्षितिज का अनुसरण करते हैं। बास जाल को उठाता है और ट्रेबल इसकी गांठों को रोशन करता है।|Dos bancos de malla triangular siguen un horizonte sinuoso. Los graves levantan la malla y los agudos iluminan sus nudos.|يتبع بنكان شبكيان مثلثيان أفقًا متعرجًا. يرفع الجهير الشبكة ويضيء الصوت الثلاثي عقدتها.
Shader · Maré cromática|Shader · Chromatic tide|着色器 · 彩色潮汐|शेडर · रंगों का ज्वार|Shader · Marea cromática|تظليل · مدّ لوني
Zen · Arte com fios|Zen · String Art|禅意 · 绕线画|ज़ेन · धागों की कला|Zen · Arte con hilos|زن · فن الخيوط
Glifos|Glyphs|字形|ग्लिफ़|Glifos|الرموز
Emojis|Emojis|表情符号|इमोजी|Emojis|الرموز التعبيرية
Alfabeto|Alphabet|字母|वर्णमाला|Alfabeto|الأبجدية
Hexadecimal|Hexadecimal|十六进制|षोडशाधारी|Hexadecimal|ست عشري
Binário|Binary|二进制|द्विआधारी|Binario|ثنائي
Arranjo|Arrangement|布局|विन्यास|Disposición|توزيع
Contracorrente|Countercurrent|逆流|विपरीत धारा|Contracorriente|تيار معاكس
Tear de luz|Light Loom|光织机|प्रकाश करघा|Telar de luz|نول الضوء
Mercúrio|Mercury|水银|पारा|Mercurio|زئبق
Dobra de coral|Coral Fold|珊瑚褶皱|मूंगा तह|Pliegue de coral|طية مرجانية
Farol de Plasma|Plasma Beacon|电光塔|विद्युत मीनार|Torre eléctrica|برج كهربائي
Bilhar Orbital|Orbital Billiards|条纹球体|धारीदार गोले|Esferas rayadas|كرات مخططة
Recife Estelar|Star Reef|绿松石星云|फ़िरोज़ी नीहारिका|Nebulosa turquesa|سديم فيروزي
Carnaval Cósmico|Cosmic Carnival|宇宙嘉年华|ब्रह्मांडीय उत्सव|Carnaval cósmico|كرنفال كوني
Areia Suspensa|Suspended Sand|沙漏|रेतघड़ी|Reloj de arena|ساعة رملية
Maré de Latão|Brass Tide|流金|तरल सोना|Oro líquido|ذهب سائل
Véu de Ametista|Amethyst Veil|紫色光幕|बैंगनी पर्दा|Cortina violeta|ستارة بنفسجية
Escrita de Vento|Wind Script|书法|सुलेख|Caligrafía|فن الخط
Monção de Glifos|Glyph Monsoon|数字雨|डिजिटल बारिश|Lluvia digital|مطر رقمي
Rente ao Mar|Sea Skimmer|掠浪|नीची लहर|Ola rasante|موجة منخفضة
Fios de Aurora|Aurora Threads|彩色瀑布|रंगों का झरना|Cascada de color|شلال الألوان
Ninho de Néon|Neon Nest|光蛇|सर्प|Serpientes|ثعابين
Seda ao Luar|Moonlit Silk|缎面|साटन|Satén|ساتان
Pontes de Fótons|Photon Bridges|光弧|प्रकाश चाप|Arcos de luz|أقواس الضوء
Vitral Submerso|Sunken Glass|蓝玻璃|नीला काँच|Vidrio azul|زجاج أزرق
Pétalas de Nanquim|Ink Petals|墨花|स्याही की बौछार|Explosión de tinta|دفقة حبر
Pista de Saturno|Saturn Speedway|光环跑道|छल्लों की राह|Pista de aros|مدرج الحلقات
Eco Pirata|Pirate Echo|信号丢失|खोया संकेत|Señal perdida|إشارة مفقودة
Asas de Cobalto|Cobalt Wings|蓝色扇面|नीले पंखे|Abanicos azules|مراوح زرقاء
Cristais Errantes|Wandering Crystals|多面体|बहुफलक|Poliedros|متعددات السطوح
Nó de Gravidade|Gravity Knot|轨道编织|कक्षीय चोटी|Trenza orbital|ضفيرة مدارية
Chuva de Âmbar|Amber Rain|金色瀑布|सुनहरा झरना|Cascada dorada|شلال ذهبي
Rastros de Mercúrio|Mercury Trails|银色光痕|चाँदी की लकीरें|Trazos de plata|خطوط فضية
Catedral Infinita|Endless Cathedral|拱形隧道|मेहराबी सुरंग|Túnel de arcos|نفق الأقواس
Estudos de movimento|Motion Studies|动态研究|गति अध्ययन|Estudios de movimiento|دراسات الحركة
Cosmic Pop|Cosmic Pop|宇宙波普|कॉस्मिक पॉप|Pop cósmico|بوب كوني
Flores, discos voadores, aliens, cogumelos e planetas giram em uma estampa 3D ao ritmo da música.|Flowers, flying saucers, aliens, mushrooms and planets spin to the beat in a 3D pattern.|花朵、飞碟、外星人、蘑菇和行星在三维图案中随音乐旋转。|फूल, उड़न तश्तरियाँ, एलियन, मशरूम और ग्रह संगीत की ताल पर एक 3D पैटर्न में घूमते हैं।|Flores, platillos volantes, extraterrestres, setas y planetas giran al ritmo de la música en un estampado 3D.|تدور الزهور والأطباق الطائرة والكائنات الفضائية والفطر والكواكب في نمط ثلاثي الأبعاد على إيقاع الموسيقى.
Escolha entre 23 cenas de luz, matéria e movimento que reagem à música.|Choose from 23 scenes of light, material and motion that respond to music.|选择23种随音乐变化的光影、材质与动态场景。|संगीत पर प्रतिक्रिया देने वाले प्रकाश, पदार्थ और गति के 23 दृश्य चुनें।|Elige entre 23 escenas de luz, materia y movimiento que reaccionan a la música.|اختر من بين 23 مشهدًا من الضوء والمادة والحركة تتفاعل مع الموسيقى.
{name} · luz e movimento que reagem à música.|{name} · light and motion that react to music.|{name} · 随音乐变化的光影与动态。|{name} · संगीत पर प्रतिक्रिया देती रोशनी और गति।|{name} · luz y movimiento que reaccionan a la música.|{name} · ضوء وحركة يتفاعلان مع الموسيقى.
Escolha entre três cascatas. Os graves abrem os fios, os médios aceleram a queda e os agudos acendem as pontas.|Choose from three cascades. Bass spreads the strands apart, mids speed up the fall and treble lights up the tips.|从三种瀑布中选择。低音让光丝散开，中音加快下落，高音点亮丝尖。|तीन जलधाराओं में से चुनें। बास धागों को फैलाता है, मध्यम स्वर गिरने की गति बढ़ाते हैं और ऊँचे स्वर सिरों को रोशन करते हैं।|Elige entre tres cascadas. Los graves separan los hilos, los medios aceleran la caída y los agudos iluminan las puntas.|اختر من بين ثلاثة شلالات. تباعد النغمات المنخفضة بين الخيوط، وتسرّع المتوسطة سقوطها، وتضيء العالية أطرافها.
01 · Farol de Plasma|01 · Plasma Beacon|01 · 电光塔|01 · विद्युत मीनार|01 · Torre eléctrica|01 · برج كهربائي
02 · Bilhar Orbital|02 · Orbital Billiards|02 · 条纹球体|02 · धारीदार गोले|02 · Esferas rayadas|02 · كرات مخططة
Maré turquesa|Turquoise Tide|绿松石潮汐|फ़िरोज़ी ज्वार|Marea turquesa|مدّ فيروزي
03 · Recife Estelar|03 · Star Reef|03 · 绿松石星云|03 · फ़िरोज़ी नीहारिका|03 · Nebulosa turquesa|03 · سديم فيروزي
05 · Areia Suspensa|05 · Suspended Sand|05 · 沙漏|05 · रेतघड़ी|05 · Reloj de arena|05 · ساعة رملية
06 · Maré de Latão|06 · Brass Tide|06 · 流金|06 · तरल सोना|06 · Oro líquido|06 · ذهب سائل
07 · Véu de Ametista|07 · Amethyst Veil|07 · 紫色光幕|07 · बैंगनी पर्दा|07 · Cortina violeta|07 · ستارة بنفسجية
08 · Escrita de Vento|08 · Wind Script|08 · 书法|08 · सुलेख|08 · Caligrafía|08 · فن الخط
09 · Monção de Glifos|09 · Glyph Monsoon|09 · 数字雨|09 · डिजिटल बारिश|09 · Lluvia digital|09 · مطر رقمي
11 · Rente ao Mar|11 · Sea Skimmer|11 · 掠浪|11 · नीची लहर|11 · Ola rasante|11 · موجة منخفضة
12 · Fios de Aurora|12 · Aurora Threads|12 · 彩色瀑布|12 · रंगों का झरना|12 · Cascada de color|12 · شلال الألوان
13 · Ninho de Néon|13 · Neon Nest|13 · 光蛇|13 · सर्प|13 · Serpientes|13 · ثعابين
14 · Seda ao Luar|14 · Moonlit Silk|14 · 缎面|14 · साटन|14 · Satén|14 · ساتان
15 · Pontes de Fótons|15 · Photon Bridges|15 · 光弧|15 · प्रकाश चाप|15 · Arcos de luz|15 · أقواس الضوء
16 · Vitral Submerso|16 · Sunken Glass|16 · 蓝玻璃|16 · नीला काँच|16 · Vidrio azul|16 · زجاج أزرق
17 · Pétalas de Nanquim|17 · Ink Petals|17 · 墨花|17 · स्याही की बौछार|17 · Explosión de tinta|17 · دفقة حبر
18 · Pista de Saturno|18 · Saturn Speedway|18 · 光环跑道|18 · छल्लों की राह|18 · Pista de aros|18 · مدرج الحلقات
20 · Eco Pirata|20 · Pirate Echo|20 · 信号丢失|20 · खोया संकेत|20 · Señal perdida|20 · إشارة مفقودة
21 · Asas de Cobalto|21 · Cobalt Wings|21 · 蓝色扇面|21 · नीले पंखे|21 · Abanicos azules|21 · مراوح زرقاء
22 · Cristais Errantes|22 · Wandering Crystals|22 · 多面体|22 · बहुफलक|22 · Poliedros|22 · متعددات السطوح
23 · Nó de Gravidade|23 · Gravity Knot|23 · 轨道编织|23 · कक्षीय चोटी|23 · Trenza orbital|23 · ضفيرة مدارية
25 · Chuva de Âmbar|25 · Amber Rain|25 · 金色瀑布|25 · सुनहरा झरना|25 · Cascada dorada|25 · شلال ذهبي
26 · Rastros de Mercúrio|26 · Mercury Trails|26 · 银色光痕|26 · चाँदी की लकीरें|26 · Trazos de plata|26 · خطوط فضية
27 · Catedral Infinita|27 · Endless Cathedral|27 · 拱形隧道|27 · मेहराबी सुरंग|27 · Túnel de arcos|27 · نفق الأقواس
Zen · Atlas de linhas|Zen · Line Atlas|禅意 · 线条图谱|ज़ेन · रेखाओं का मानचित्र|Zen · Atlas de líneas|زن · أطلس الخطوط
Explore 23 desenhos de luz, tinta e movimento ao ritmo da música.|Explore 23 drawings of light, ink and motion in time with the music.|跟随音乐探索 23 幅光、墨与动态画作。|संगीत की लय पर प्रकाश, स्याही और गति के 23 चित्र देखें।|Explora 23 dibujos de luz, tinta y movimiento al ritmo de la música.|استكشف 23 رسمة من الضوء والحبر والحركة على إيقاع الموسيقى.
Cascata suspensa|Suspended Cascade|悬浮瀑布|झूलता झरना|Cascada suspendida|شلال معلق
Seda âmbar|Amber Silk|琥珀丝绸|अंबर रेशम|Seda ámbar|حرير كهرماني
Cidade vertical|Vertical City|垂直城市|ऊर्ध्व शहर|Ciudad vertical|مدينة عمودية
Órbitas de opala|Opal Orbits|蛋白石轨道|ओपल की कक्षाएँ|Órbitas de ópalo|مدارات الأوبال
Maré estelar|Stellar Tide|星辰潮汐|तारकीय ज्वार|Marea estelar|مد نجمي
Meridianos|Meridians|子午线|याम्योत्तर|Meridianos|خطوط الزوال
Fitas solares|Solar Ribbons|太阳丝带|सौर रिबन|Cintas solares|أشرطة شمسية
Ponte de pérolas|Pearl Bridge|珍珠之桥|मोतियों का पुल|Puente de perlas|جسر اللآلئ
Pincel de vento|Wind Brush|风之画笔|हवा की कूची|Pincel de viento|فرشاة الريح
Chuva de vidro|Glass Rain|玻璃雨|काँच की बारिश|Lluvia de vidrio|مطر زجاجي
Mar de cobre|Copper Sea|铜海|ताँबे का सागर|Mar de cobre|بحر النحاس
Cascata elétrica|Electric Cascade|电光瀑布|बिजली की जलधारा|Cascada eléctrica|شلال كهربائي
Jardim de circuitos|Circuit Garden|电路花园|परिपथों का बगीचा|Jardín de circuitos|حديقة الدارات
Lâminas de seda|Silk Blades|丝绸薄刃|रेशम की धारें|Láminas de seda|شفرات الحرير
Dueto no lago|Lakeside Duet|湖上二重奏|झील पर युगल|Dueto en el lago|ثنائي على البحيرة
Vitrais de som|Stained Glass of Sound|声音彩窗|ध्वनि की रंगीन काँच कला|Vitrales de sonido|زجاج الصوت المعشق
Nó de luz|Knot of Light|光之结|प्रकाश की गाँठ|Nudo de luz|عقدة الضوء
Prisma aberto|Open Prism|开放棱镜|खुला प्रिज्म|Prisma abierto|منشور مفتوح
Caligrafia do ar|Air Calligraphy|空气书法|हवा की सुलेख कला|Caligrafía del aire|خط الهواء
Rios de néon|Neon Rivers|霓虹河流|नियॉन नदियाँ|Ríos de neón|أنهار النيون
Chuva de ouro|Golden Rain|黄金雨|सुनहरी बारिश|Lluvia de oro|مطر الذهب
Corte de luar|Moonlight Cut|月光切影|चाँदनी की धार|Corte de luna|قطع ضوء القمر
Arcos de maré|Tidal Arches|潮汐拱门|ज्वार के मेहराब|Arcos de marea|أقواس المد
Desenhe espirais, leques e curvas ao ritmo da música.|Draw spirals, fans and curves in time with the music.|跟随音乐绘制螺旋、扇形与曲线。|संगीत की लय पर सर्पिल, पंखे और वक्र बनाएँ।|Dibuja espirales, abanicos y curvas al ritmo de la música.|ارسم لوالب ومراوح ومنحنيات على إيقاع الموسيقى.
Linhas dançantes|Dancing Lines|舞动的线条|नाचती रेखाएँ|Líneas danzantes|خطوط راقصة
Apagar aos poucos|Gradually erase|逐渐擦除|धीरे-धीरे मिटाएँ|Borrar poco a poco|مسح تدريجي
Esfumar o fundo|Smudge the background|渐晕背景|पृष्ठभूमि को धुँधला करें|Difuminar el fondo|تمويه الخلفية
Espessura por frequência|Width by frequency|频率控制线宽|आवृत्ति से मोटाई|Grosor por frecuencia|سماكة حسب التردد
Carvão granulado|Grainy charcoal|颗粒炭笔|दानेदार चारकोल|Carboncillo granulado|فحم حبيبي
Colorido|Colorful|彩色|रंगीन|A color|ملون
Hachura cruzada|Cross-hatching|交叉排线|क्रॉस हैचिंग|Tramado cruzado|تهشير متقاطع
Espiral de fios|String Spiral|丝线螺旋|धागों का सर्पिल|Espiral de hilos|دوامة الخيوط
Arcos de tinta|Ink arcs|墨弧|स्याही के चाप|Arcos de tinta|أقواس الحبر
Curvas sobrepostas|Overlapping curves|叠加曲线|एक-दूसरे पर चढ़े वक्र|Curvas superpuestas|منحنيات متداخلة
Mosaico à mão|Hand-drawn mosaic|手绘马赛克|हाथ से बनाया मोज़ेक|Mosaico a mano|فسيفساء مرسومة باليد
Pincel seco|Dry brush|干笔|सूखी कूची|Pincel seco|فرشاة جافة
Rabiscos|Doodles|涂鸦|डूडल|Garabatos|خربشات
Quadros em espiral|Spiral frames|螺旋方框|सर्पिल चौखटे|Marcos en espiral|إطارات لولبية
Cabos em perspectiva|Cables in perspective|透视线缆|परिप्रेक्ष्य में तार|Cables en perspectiva|كابلات بالمنظور
Sem retícula|No halftone|无网点|बिना हाफ़टोन|Sin trama|بلا تنقيط
Linhas e curvas|Lines and Curves|直线与曲线|रेखाएँ और वक्र|Líneas y curvas|خطوط ومنحنيات
Dithering|Dithering|抖动处理|डिथरिंग|Tramado|تنقيط
Retícula de pontos|Halftone dots|网点|हाफ़टोन बिंदु|Trama de puntos|نقاط الطباعة
Hachura diagonal|Diagonal hatching|斜排线|तिरछी रेखाएँ|Rayado diagonal|تهشير قطري
Grão de tinta|Ink grain|墨粒|स्याही के कण|Grano de tinta|حبيبات الحبر
Tinta de 1 bit|1-bit Ink|单色墨水|एक-बिट स्याही|Tinta de 1 bit|حبر أحادي البت
Pincel|Brush|画笔|कूची|Pincel|فرشاة
Desenho sem fim|Endless Drawing|无尽绘卷|अंतहीन चित्र|Dibujo sin fin|رسم بلا نهاية
Voronoi|Voronoi|沃罗诺伊图|वोरोनोई|Voronoi|فورونوي
Zen · Ondas harmônicas|Zen · Harmonic Waves|禅意 · 谐波|ज़ेन · हार्मोनिक तरंगें|Zen · Ondas armónicas|زن · موجات توافقية
Ondas suaves em camadas. Escolha Banho de cor para uma transição lenta de tons com luzes sincronizadas à tela.|Soft waves in layers. Choose Color Wash for a slow shift in hues with screen-synced lights.|柔和的波浪层层起伏。选择色彩晕染，让与屏幕同步的灯光缓慢变色。|परतों में उठती कोमल तरंगें। स्क्रीन से सिंक की गई रोशनी में धीरे-धीरे बदलते रंगों के लिए रंगों की धुंध चुनें।|Ondas suaves en capas. Elige Baño de color para que los tonos cambien lentamente con luces sincronizadas con la pantalla.|موجات ناعمة في طبقات. اختر تدرج الألوان لتتبدل الدرجات ببطء مع الأضواء المتزامنة مع الشاشة.
Zen · Espiral de fios|Zen · String Spiral|禅意 · 丝线螺旋|ज़ेन · धागों का सर्पिल|Zen · Espiral de hilos|زن · دوامة الخيوط
Quadrados girados desenham uma espiral de fios separados. O olhar avança devagar para o centro.|Rotated squares form a spiral of separated threads. The view glides slowly toward the center.|旋转的方形构成丝线彼此分离的螺旋，视角缓慢移向中心。|घूमे हुए वर्ग अलग-अलग धागों का सर्पिल बनाते हैं। दृश्य धीरे-धीरे केंद्र की ओर बढ़ता है।|Cuadrados girados forman una espiral de hilos separados. La vista avanza lentamente hacia el centro.|مربعات مدوّرة ترسم دوامة من خيوط متباعدة. تتحرك الرؤية ببطء نحو المركز.
Zen · Linhas e curvas|Zen · Lines and Curves|禅意 · 直线与曲线|ज़ेन · रेखाएँ और वक्र|Zen · Líneas y curvas|زن · خطوط ومنحنيات
Linhas retas se abrem em leques e arcos. Traços precisos alternam com tramas suaves.|Straight lines unfurl into fans and arcs. Precise strokes alternate with soft meshes.|直线展开成扇形和弧线，精细线条与柔和网纹交替出现。|सीधी रेखाएँ पंखों और चापों में खुलती हैं। सधे हुए स्ट्रोक और मुलायम जालियाँ बारी-बारी से उभरते हैं।|Las líneas rectas se abren en abanicos y arcos. Los trazos precisos alternan con mallas suaves.|تتفتح الخطوط المستقيمة إلى مراوح وأقواس. تتناوب الخطوط الدقيقة مع شبكات ناعمة.
Zen · Jardim japonês|Zen · Japanese Garden|禅意 · 日式庭园|ज़ेन · जापानी बगीचा|Zen · Jardín japonés|زن · حديقة يابانية
Nuvens passam sobre um lago tranquilo. Pétalas e folhas caem perto da margem, entre reflexos e ondulações.|Clouds drift over a quiet pond. Petals and leaves fall by the shore among reflections and ripples.|云朵飘过平静的池塘，花瓣和叶片飘落在岸边的倒影与涟漪之间。|शांत तालाब पर बादल तैरते हैं। किनारे के पास पंखुड़ियाँ और पत्तियाँ प्रतिबिंबों और लहरों के बीच गिरती हैं।|Las nubes pasan sobre un estanque tranquilo. Los pétalos y las hojas caen junto a la orilla, entre reflejos y ondas.|تمر الغيوم فوق بركة هادئة. تتساقط البتلات والأوراق قرب الضفة بين الانعكاسات والتموجات.
Banho de cor|Color Wash|色彩晕染|रंगों की धुंध|Baño de color|تدرج الألوان
Ondas espelhadas|Mirrored waves|镜像波纹|दर्पण तरंगें|Ondas reflejadas|موجات متناظرة
Seda diagonal|Diagonal silk|斜纹丝绸|तिरछा रेशम|Seda diagonal|حرير مائل
Dunas de seda|Silk dunes|丝绸沙丘|रेशमी टीले|Dunas de seda|كثبان حريرية
Véus de aurora|Aurora veils|极光帷幕|ध्रुवीय ज्योति के पर्दे|Velos de aurora|ستائر الشفق
Laço de maré|Tidal knot|潮汐结|ज्वार की गाँठ|Lazo de marea|عقدة المدّ
Flor de água|Water blossom|水之花|जल पुष्प|Flor de agua|زهرة الماء
Espiral de névoa|Mist spiral|雾之螺旋|धुंध का भँवर|Espiral de niebla|دوامة الضباب
Horizonte lunar|Moonlit horizon|月下地平线|चाँदनी में क्षितिज|Horizonte lunar|أفق مقمر
Brilho perolado|Pearlescent glow|珠光|मोती जैसी चमक|Brillo nacarado|توهج لؤلؤي
Fios finos|Fine threads|细丝|बारीक धागे|Hilos finos|خيوط رفيعة
Vinheta|Vignette|暗角|धुँधले किनारे|Viñeta|تعتيم الحواف
Giz de cera|Wax Crayon|蜡笔|मोम की क्रेयॉन|Cera|قلم الشمع
Papel noturno|Midnight Paper|夜色纸张|रात का कागज़|Papel nocturno|ورق ليلي
Grafite suave|Soft graphite|柔和石墨|मुलायम ग्रेफाइट|Grafito suave|غرافيت ناعم
Fio único|Single thread|单线|एकल धागा|Hilo único|خيط واحد
Traço angular|Angular ink|棱角墨线|कोणीय स्याही|Tinta angular|خطوط حبر زاويّة
Pigmentos quentes e frios se dobram como tinta. Médios curvam as faixas e agudos revelam centelhas no grão.|Warm and cool pigments fold like paint. Midrange frequencies bend the ribbons, and treble reveals sparks in the texture.|冷暖色颜料像油彩一样层层翻卷。中频使色带弯曲，高频让纹理中闪出火花。|गर्म और ठंडे रंग पेंट की तरह मुड़ते हैं। मध्य आवृत्तियाँ रंगों की पट्टियाँ मोड़ती हैं और ऊँची आवृत्तियाँ बनावट में चमक जगाती हैं।|Los pigmentos cálidos y fríos se pliegan como pintura. Los medios curvan las franjas y los agudos hacen brillar chispas en la textura.|تتموّج الأصباغ الدافئة والباردة مثل الطلاء. تثني الترددات المتوسطة الشرائط، وتبرز الترددات العالية ومضات في الملمس.
MilkDrop · Vórtice de vidro|MilkDrop · Glass Vortex|MilkDrop · 玻璃漩涡|MilkDrop · काँच का भँवर|MilkDrop · Vórtice de vidrio|MilkDrop · دوامة الزجاج
Um pentágono de vidro e a onda do áudio deixam espirais que se torcem a cada quadro. Importe seus próprios arquivos .milk pelo editor.|A glass pentagon and the audio wave leave spirals that twist with each frame. Import your own .milk files through the editor.|玻璃五边形和音频波留下的螺旋随着每一帧而扭曲。通过编辑器导入您自己的 .milk 文件。|एक ग्लास पेंटागन और ऑडियो तरंग सर्पिल छोड़ते हैं जो प्रत्येक फ्रेम के साथ मुड़ते हैं। संपादक के माध्यम से अपनी स्वयं की .milk फ़ाइलें आयात करें।|Un pentágono de cristal y la onda de audio dejan espirales que se retuercen con cada fotograma. Importa tus propios archivos .milk a través del editor.|يترك البنتاغون الزجاجي والموجة الصوتية أشكالًا حلزونية تلتف مع كل إطار. قم باستيراد ملفات .milk الخاصة بك من خلال المحرر.
Shader · Túnel de íris|Shader · Iris tunnel|着色器 · 虹膜隧道|शेडर · आइरिस सुरंग|Shader · Túnel de iris|تظليل · نفق القزحية
Voo em primeira pessoa por túneis com janelas musicais, armadilhas e portas recortadas. O HUD projeta a rota e destrava portas. Use as setas para escolher saídas dos discos e F ou clique no palco para disparar.|First-person flight through tunnels with musical windows, traps and cut-out doors. The HUD projects the route and unlocks doors. Use the arrow keys to choose the discs’ exits; press F or click the stage to fire.|以第一人称飞过带有音乐窗、陷阱和镂空门的隧道。抬头显示器投射路线并解锁门。用方向键选择圆盘出口；按 F 或单击舞台发射。|संगीतमय खिड़कियों, जालों और कटे हुए दरवाज़ों वाली सुरंगों में प्रथम-पुरुष उड़ान। HUD रास्ता दिखाता है और दरवाज़े खोलता है। डिस्क के निकास चुनने के लिए तीर कुंजियाँ दबाएँ। फ़ायर करने के लिए F दबाएँ या मंच पर क्लिक करें।|Vuelo en primera persona por túneles con ventanas musicales, trampas y puertas recortadas. El HUD proyecta la ruta y desbloquea puertas. Usa las flechas para elegir las salidas de los discos y pulsa F o haz clic en el escenario para disparar.|طيران بمنظور الشخص الأول عبر أنفاق بنوافذ موسيقية وفخاخ وأبواب مفرغة. تعرض شاشة المعلومات المسار وتفتح الأبواب. اختر مخارج الأقراص بمفاتيح الأسهم، واضغط F أو انقر على المشهد للإطلاق.
Shader · túnel sólido|Shader · Solid tunnel|着色器 · 实体隧道|शेडर · ठोस सुरंग|Shader · Túnel sólido|تظليل · نفق صلب
Encruzilhadas com duas ou três entradas independentes e anteparos reforçados. Use as setas para escolher as entradas laterais ou verticais e Enter para seguir pelo meio quando houver uma terceira entrada.|Junctions with two or three independent entrances and reinforced barriers. Use the arrow keys to choose the side or vertical entrances, and press Enter to take the middle path when a third entrance is available.|路口有两个或三个独立入口和加固隔板。用方向键选择侧面或上下入口，有第三个入口时按 Enter 走中间。|चौराहों पर दो या तीन स्वतंत्र प्रवेश और मज़बूत अवरोध हैं। किनारे या ऊपर-नीचे के प्रवेश चुनने के लिए तीर कुंजियाँ दबाएँ। तीसरा प्रवेश मिलने पर बीच का रास्ता लेने के लिए Enter दबाएँ।|Encrucijadas con dos o tres entradas independientes y mamparos reforzados. Usa las flechas para elegir las entradas laterales o verticales y pulsa Enter para seguir por el centro si hay una tercera entrada.|تقاطعات بمدخلين أو ثلاثة مداخل مستقلة وحواجز معززة. استخدم الأسهم لاختيار المداخل الجانبية أو الرأسية، واضغط Enter لسلوك الوسط عند توفر مدخل ثالث.
Shader · fogo turbulento|Shader · Turbulent fire|着色器 · 翻腾火焰|शेडर · उफनती आग|Shader · Fuego turbulento|تظليل · نار متأججة
Fogo volumétrico sobre um leito amplo de brasas, fumaça oclusiva e plumas térmicas geradas pelos ataques.|Volumetric fire over a wide bed of embers, occlusive smoke and thermal plumes generated by attacks.|攻击产生的宽阔余烬、闭塞烟雾和热羽流上的体积火灾。|हमलों से उत्पन्न अंगारों, छाए हुए धुएं और थर्मल प्लम के विस्तृत बिस्तर पर विशाल आग।|Fuego volumétrico sobre un amplio lecho de brasas, humo oclusivo y columnas térmicas generadas por los ataques.|حريق حجمي فوق طبقة واسعة من الجمر والدخان المسدود والأعمدة الحرارية الناتجة عن الهجمات.
Shader · difração de pista|Shader · Dance floor diffraction|着色器 · 舞池衍射|शेडर · डांस फ़्लोर विवर्तन|Shader · Difracción de pista|تظليل · حيود ساحة الرقص
Uma roseta de difração protagonista, ordens secundárias discretas e simetrias que sofrem mutações lentas.|A prominent diffraction rosette, subtle secondary orders and symmetries that change slowly.|醒目的衍射玫瑰图样、细微的次级衍射级次，以及缓慢变化的对称结构。|प्रमुख विवर्तन रोसेट, हल्के द्वितीयक विवर्तन क्रम और धीरे-धीरे बदलती सममितियाँ।|Una roseta de difracción destacada, órdenes secundarios sutiles y simetrías que cambian lentamente.|وردة حيود بارزة ومراتب ثانوية خفيفة وتناظرات تتغير ببطء.
Shader · Octogramas orbitais|Shader · Orbiting octagrams|着色器 · 轨道八角星|शेडर · परिक्रमा करते अष्टतारे|Shader · Octagramas orbitales|تظليل · نجوم ثمانية تدور
Arquitetura transparente com galerias e cópias recursivas do octograma; a música alterna os planos em destaque.|Transparent architecture with galleries and recursive copies of the octagram; the music alternates the highlighted planes.|透明的架构，带有画廊和八角形的递归副本；音乐交替突出显示的平面。|दीर्घाओं और ऑक्टाग्राम की पुनरावर्ती प्रतियों के साथ पारदर्शी वास्तुकला; संगीत हाइलाइट किए गए विमानों को वैकल्पिक करता है।|Arquitectura transparente con galerías y copias recursivas del octagrama; la música alterna los planos resaltados.|بنية شفافة مع صالات عرض ونسخ متكررة من المثمن؛ تتناوب الموسيقى بين المستويات المميزة.
Fractal · Galerias de Menger|Fractal · Menger galleries|分形 · 门格尔长廊|फ्रैक्टल · मेंगर दीर्घाएँ|Fractal · Galerías de Menger|كسوري · أروقة منغر
Viagem por um labirinto de cubos. Graves aceleram o voo, médios guiam as curvas e agudos iluminam as juntas.|Journey through a maze of cubes. Bass accelerates flight, mids guide curves and treble illuminates joints.|穿越立方体迷宫的旅程。低音加速飞行，中音引导曲线，高音照亮关节。|घनों की भूलभुलैया के माध्यम से यात्रा करें। बास उड़ान को तेज़ करता है, बीच में मोड़ दिखाता है और ट्रेबल जोड़ों को रोशन करता है।|Viaja a través de un laberinto de cubos. Los graves aceleran el vuelo, los medios guían las curvas y los agudos iluminan las articulaciones.|رحلة عبر متاهة من المكعبات. يعمل الجهير على تسريع الطيران، ومنحنيات التوجيه المتوسطة والثلاثية تضيء المفاصل.
Fractal · Opala|Fractal · Opal|分形 · 蛋白石|फ्रैक्टल · ओपल|Fractal · Ópalo|كسوري · أوبال
Uma órbita entre cristais octaédricos. A música conduz a câmera e muda os reflexos do cristal.|An orbit between octahedral crystals. The music drives the camera and changes the reflections of the crystal.|八面体晶体之间的轨道。音乐驱动相机并改变水晶的反射。|अष्टफलकीय क्रिस्टलों के बीच की एक कक्षा। संगीत कैमरे को चलाता है और क्रिस्टल के प्रतिबिंबों को बदल देता है।|Una órbita entre cristales octaédricos. La música mueve la cámara y cambia los reflejos del cristal.|مدار بين بلورات ثماني السطوح. تعمل الموسيقى على تشغيل الكاميرا وتغير انعكاسات الكريستال.
Jardim fractal com filamentos e braços perturbados suavemente por doze regiões do espectro.|Fractal garden with filaments and arms gently disturbed by twelve regions of the spectrum.|分形花园，其细丝和手臂受到十二个光谱区域的轻轻干扰。|तंतुओं और भुजाओं वाला भग्न उद्यान स्पेक्ट्रम के बारह क्षेत्रों से धीरे-धीरे परेशान होता है।|Jardín fractal con filamentos y brazos suavemente perturbados por doce regiones del espectro.|حديقة كسورية ذات خيوط وأذرع منزعجة بلطف من خلال اثنتي عشرة منطقة من الطيف.
Mandala · nebulosa fractal|Mandala · Fractal nebula|曼陀罗 · 分形星云|मंडल · फ्रैक्टल नीहारिका|Mandala · Nebulosa fractal|ماندالا · سديم كسوري
Nuvens cromáticas em 4 a 12 pétalas espelhadas. Graves mudam a simetria, médios deformam as dobras e agudos iluminam o fractal.|Chromatic clouds with 4 to 12 mirrored petals. Lows change the symmetry, mids deform the folds and highs illuminate the fractal.|带有 4 至 12 个镜面花瓣的彩色云朵。低点改变对称性，中点使褶皱变形，高点照亮分形。|4 से 12 प्रतिबिंबित पंखुड़ियों वाले रंगीन बादल। चढ़ाव समरूपता को बदलते हैं, मध्य भाग सिलवटों को विकृत करते हैं और चढ़ाव फ्रैक्टल को रोशन करते हैं।|Nubes cromáticas de 4 a 12 pétalos espejados. Los mínimos cambian la simetría, los medios deforman los pliegues y los máximos iluminan el fractal.|سحب لونية تحتوي على 4 إلى 12 بتلة معكوسة. تغير المستويات المنخفضة التماثل، وتشوه الخطوط المتوسطة الطيات، وتضيء الارتفاعات الفراكتل.
Nebular Afterglow · versão musical|Nebular Afterglow · Musical version|Nebular Afterglow · 音乐版|Nebular Afterglow · संगीत संस्करण|Nebular Afterglow · Versión musical|Nebular Afterglow · نسخة موسيقية
Adaptação próxima do original de Geckoo1337. Graves impulsionam a viagem, médios acendem as nuvens e agudos iluminam o halo.|Adaptation close to the original by Geckoo1337. Bass propels the trip, mids light up the clouds, and highs light up the halo.|与 Geckoo1337 的原作接近的改编。低音推动旅程，中音点亮云彩，高音点亮光环。|Geckoo1337 द्वारा मूल के करीब अनुकूलन। बास यात्रा को आगे बढ़ाता है, मध्य बादलों को रोशन करता है, और ऊँचाइयाँ प्रभामंडल को रोशन करती हैं।|Adaptación cercana al original de Geckoo1337. Los graves impulsan el viaje, los medios iluminan las nubes y los agudos iluminan el halo.|التكيف قريب من الأصل بواسطة Geckoo1337. يدفع الجهير الرحلة، والوسط يضيء السحب، والارتفاعات تضيء الهالة.
Nebulosa · halo fractal|Nebula · Fractal halo|星云 · 分形光环|नीहारिका · फ्रैक्टल प्रभामंडल|Nebulosa · Halo fractal|سديم · هالة كسورية
Nebula Fall|Nebula Fall|星云坠落|नीहारिका का अवतरण|Nebula Fall|سقوط السديم
Fractal Halo|Fractal Halo|分形光环|फ्रैक्टल प्रभामंडल|Halo fractal|هالة كسورية
Escolha entre Mandala e Fractal Halo no controle Modelo. Nuvens, dobras fractais e saltos de queda acompanham a música.|Choose Mandala or Fractal Halo in the Model control. Clouds, fractal folds and plunges follow the music.|在“模型”控件中选择“曼陀罗”或“分形光环”。云层、分形折叠与俯冲随音乐而动。|मॉडल नियंत्रण में मंडल या फ्रैक्टल प्रभामंडल चुनें। बादल, फ्रैक्टल की तहें और गोते संगीत के साथ चलते हैं।|Elige Mandala o Halo fractal en el control Modelo. Las nubes, los pliegues fractales y las caídas en picado siguen la música.|اختر «ماندالا» أو «هالة كسورية» من عنصر التحكم «النموذج». تتحرك السحب والطيات الكسورية والانحدارات المفاجئة مع الموسيقى.
Nebula Fall é uma criação do PutsPuts. Nos inspiramos bastante no trabalho de Geckoo1337, que é maravilhoso, para criar nossa própria experiência visual e musical.|Nebula Fall is a PutsPuts creation. Geckoo1337's wonderful work inspired us to create our own visual and musical experience.|《星云坠落》由 PutsPuts 创作。Geckoo1337 的出色作品启发了我们，促使我们打造自己的视听体验。|नीहारिका का अवतरण PutsPuts की रचना है। Geckoo1337 के शानदार काम से प्रेरित होकर हमने अपना दृश्य और संगीत अनुभव बनाया।|Nebula Fall es una creación de PutsPuts. El maravilloso trabajo de Geckoo1337 nos inspiró a crear nuestra propia experiencia visual y musical.|«سقوط السديم» من إبداع PutsPuts. ألهمنا عمل Geckoo1337 الرائع لنبتكر تجربتنا البصرية والموسيقية الخاصة.
Nuvens cromáticas e um halo de dobras fractais. Graves iluminam o núcleo, médios acendem o gás e agudos realçam o halo.|Chromatic clouds and a halo of fractal folds. Bass illuminates the core, mids ignite the gas, and treble highlights the halo.|彩色云和分形褶皱的光环。低音照亮核心，中音点燃气体，高音突出光环。|रंगीन बादल और भग्न सिलवटों का प्रभामंडल। बास कोर को प्रकाशित करता है, मध्य गैस को प्रज्वलित करता है, और ट्रेबल प्रभामंडल को उजागर करता है।|Nubes cromáticas y un halo de pliegues fractales. Los graves iluminan el núcleo, los medios encienden el gas y los agudos resaltan el halo.|السحب اللونية وهالة من الطيات الكسورية. يضيء الجهير القلب، ويشعل الوسط الغاز، ويسلط الصوت الثلاثي الضوء على الهالة.
Shader · Deriva estelar|Shader · Stellar drift|着色器 · 星际漂流|शेडर · तारों का बहाव|Shader · Deriva estelar|تظليل · انجراف نجمي
Violeta|Violet|紫罗兰色|बैंगनी|Violeta|بنفسجي
Poeira interestelar|Interstellar dust|星际尘埃|अंतरतारकीय धूल|Polvo interestelar|غبار بين النجوم
Brilho do gás|Gas glow|气体辉光|गैस की चमक|Resplandor del gas|توهج الغاز
Voe entre nuvens de gás e poeira. Cada faixa de frequência acende estrelas diferentes. Clique perto de uma delas para lançar um eco de luz.|Fly through clouds of gas and dust. Each frequency band lights up different stars. Click near a star to send out a light echo.|穿越气体与尘埃形成的星云。不同频段点亮不同的恒星。点击恒星附近，让光回声向外扩散。|गैस और धूल के बादलों के बीच उड़ें। हर आवृत्ति समूह अलग-अलग तारों को रोशन करता है। प्रकाश की लहर भेजने के लिए किसी तारे के पास क्लिक करें।|Vuela entre nubes de gas y polvo. Cada banda de frecuencia enciende distintas estrellas. Haz clic cerca de una estrella para enviar un eco de luz.|حلّق بين سحب الغاز والغبار. يضيء كل نطاق ترددي نجومًا مختلفة. انقر قرب نجم لإطلاق صدى ضوئي.
Shader · Laser na fumaça|Shader · Laser in smoke|着色器 · 烟雾激光|शेडर · धुएँ में लेज़र|Shader · Láser en el humo|تظليل · ليزر في الدخان
Lâminas de luz, leques cruzados e cortinas de laser na fumaça, em sincronia com a música.|Light blades, crossed fans and laser curtains in the smoke, in sync with the music.|烟雾中与音乐同步的光刃、交叉扇形和激光幕。|संगीत के साथ तालमेल में धुएँ के बीच प्रकाश की धारियाँ, क्रॉस पंखे और लेज़र पर्दे।|Hojas de luz, abanicos cruzados y cortinas láser en el humo, al ritmo de la música.|شفرات ضوئية ومراوح متقاطعة وستائر ليزر وسط الدخان، متزامنة مع الموسيقى.
Shader · Corredor de luz|Shader · Corridor of light|着色器 · 光之长廊|शेडर · प्रकाश गलियारा|Shader · Pasillo de luz|تظليل · ممر ضوئي
Barras luminosas em um corredor curvo profundo; doze regiões do espectro e ecos musicais. Base: Jan Mróz (jaszunio15), CC BY 3.0; adaptação putsputs.|Light bars in a deep curved corridor, twelve regions of the spectrum and musical echoes. Based on Jan Mróz (jaszunio15), CC BY 3.0; adapted by putsputs.|灯条位于幽深弯曲的走廊中，呈现十二个频谱区域和音乐回声。基于 Jan Mróz（jaszunio15）的作品，CC BY 3.0；由 putsputs 改编。|गहरी घुमावदार गलियारे में रोशनी की पट्टियाँ, स्पेक्ट्रम के बारह क्षेत्र और संगीत की प्रतिध्वनियाँ। मूल रचना Jan Mróz (jaszunio15), CC BY 3.0; रूपांतरण putsputs।|Barras luminosas en un corredor curvo y profundo, doce regiones del espectro y ecos musicales. Basado en Jan Mróz (jaszunio15), CC BY 3.0. Adaptación de putsputs.|أشرطة ضوئية في ممر عميق منحني، مع اثنتي عشرة منطقة من الطيف وأصداء موسيقية. استنادًا إلى عمل Jan Mróz (jaszunio15) بترخيص CC BY 3.0، بتعديل من putsputs.
Shader · Dobra estelar|Shader · Star warp|着色器 · 星际跃迁|शेडर · तारकीय मोड़|Shader · Curvatura estelar|تظليل · انحناء نجمي
Dobra suave. A música aproxima estrelas e os picos fortes acendem um brilho.|Smooth fold. The music brings stars closer and the strong peaks ignite a glow.|平滑折叠。音乐拉近了星星的距离，坚固的山峰点燃了光芒。|चिकनी तह. संगीत सितारों को करीब लाता है और मजबूत चोटियाँ एक चमक पैदा करती हैं।|Pliegue liso. La música acerca las estrellas y los fuertes picos encienden un resplandor.|أضعاف على نحو سلس. الموسيقى تقرب النجوم وتشعل القمم القوية توهجًا.
Seda espelhada com rastros luminosos. A média de faixas ativas muda a simetria.|Mirrored silk with luminous trails. The average of the active frequency bands changes the symmetry.|镜像丝绸带着发光轨迹。活跃频段的平均值改变对称性。|प्रतिबिंबित रेशम पर चमकते निशान हैं। सक्रिय आवृत्ति बैंड का औसत सममिति बदलता है।|Seda reflejada con estelas luminosas. El promedio de las bandas de frecuencia activas cambia la simetría.|حرير منعكس بآثار مضيئة. يغيّر متوسط نطاقات التردد النشطة التناظر.
Peças de vidro colorido com histórico, bordas suavizadas e bloom.|Soft-edged stained glass preserves past frames.|柔边彩色玻璃保留之前的画面。|नरम किनारों वाला रंगीन काँच पुराने दृश्य सँजोता है।|Vidrio de color con bordes suaves conserva cuadros anteriores.|يحفظ الزجاج الملون ناعم الحواف الإطارات السابقة.
Fogo em resolução reduzida com advecção longa, combustível por frequência, rajadas Perlin e brasas que sobem.|Reduced resolution fire with long advection, frequency fuel, Perlin bursts and rising embers.|长平流、频率燃料、柏林爆发和上升余烬导致火灾分辨率降低。|लंबे संवहन, आवृत्ति ईंधन, पर्लिन के फटने और बढ़ते अंगारों के साथ कम रिज़ॉल्यूशन वाली आग।|Fuego de resolución reducida con advección larga, combustible de frecuencia, ráfagas de Perlin y brasas ascendentes.|انخفاض دقة النار مع التأفق الطويل والوقود المتكرر وانفجارات بيرلين والجمر المتصاعد.
Observatório polar facetado, amostragem espelhada e oito segundos de memória.|Faceted polar observatory, mirror sampling and eight seconds of memory.|多面极地天文台、镜像采样和八秒内存。|मुखित ध्रुवीय वेधशाला, दर्पण नमूनाकरण और आठ सेकंड की स्मृति।|Observatorio polar facetado, muestreo en espejo y ocho segundos de memoria.|المرصد القطبي ذو الأوجه، وأخذ عينات من المرآة، وثماني ثوانٍ من الذاكرة.
Rosas harmônicas com nervuras, bloom, centelhas e respiração musical. Detalhes surgem e somem com as frases.|Harmonic roses with veins, bloom, sparks and a musical pulse. Details appear and disappear with musical phrases.|和谐的玫瑰带有纹脉、辉光、火花和随音乐起伏的脉动。细节随乐句出现和消失。|संगीत के साथ धड़कते गुलाब, जिनमें नसें, चमक और चिंगारियाँ हैं। संगीत के वाक्यांशों के साथ बारीकियाँ उभरती और मिटती हैं।|Rosas armónicas con nervaduras, resplandor, chispas y pulso musical. Los detalles aparecen y desaparecen con las frases musicales.|ورود متناغمة بعروق وتوهج وشرارات ونبض موسيقي. تظهر التفاصيل وتختفي مع العبارات الموسيقية.
Reflexos vermelhos e azuis como luzes de polícia através de vidro, alternância musical e manchas de luz.|Red and blue reflections like police lights through glass, alternating music and patches of light.|红色和蓝色的反射就像透过玻璃的警灯，交替的音乐和光斑。|कांच के माध्यम से पुलिस की रोशनी जैसे लाल और नीले प्रतिबिंब, बारी-बारी से संगीत और प्रकाश के टुकड़े।|Reflejos rojos y azules como luces de policía a través del cristal, alternando música y manchas de luz.|انعكاسات حمراء وزرقاء مثل أضواء الشرطة عبر الزجاج، والموسيقى المتناوبة وبقع الضوء.
Espectro espelhado, luz de entrada e paisagens geométricas nas paredes; cada trecho guarda suas cores musicais.|Mirrored spectrum, entrance light and geometric landscapes on the walls; each excerpt retains its musical colors.|墙壁上的镜面光谱、入口光和几何景观；每个选段都保留了其音乐色彩。|दीवारों पर प्रतिबिंबित स्पेक्ट्रम, प्रवेश प्रकाश और ज्यामितीय परिदृश्य; प्रत्येक अंश अपने संगीतमय रंग को बरकरार रखता है।|Espectro espejado, luz de entrada y paisajes geométricos en las paredes; cada extracto conserva sus colores musicales.|طيف المرايا وإضاءة المدخل والمناظر الطبيعية الهندسية على الجدران؛ يحتفظ كل مقتطف بألوانه الموسيقية.
Julia com movimento interno por regiões do espectro, braços vivos e parâmetros complexos suavizados.|Julia with internal movement through spectrum regions, live arms and smoothed complex parameters.|Julia 通过频谱区域、活动臂和平滑的复杂参数进行内部运动。|स्पेक्ट्रम क्षेत्रों, जीवित हथियारों और सुचारू जटिल मापदंडों के माध्यम से आंतरिक आंदोलन के साथ जूलिया।|Julia con movimiento interno a través de regiones del espectro, brazos vivos y parámetros complejos suavizados.|جوليا ذات حركة داخلية عبر مناطق الطيف وأذرع حية ومعلمات معقدة سلسة.
Mandelbrot com perturbações locais sutis, preservando o cardioide e os satélites durante a viagem.|Mandelbrot with subtle local perturbations, preserving the cardioid and satellites during travel.|Mandelbrot 具有微妙的局部扰动，在旅行过程中保留心形线和卫星线。|मैंडलब्रॉट सूक्ष्म स्थानीय गड़बड़ी के साथ, यात्रा के दौरान कार्डियोइड और उपग्रहों को संरक्षित करता है।|Mandelbrot con sutiles perturbaciones locales, preservando el cardioide y los satélites durante el viaje.|ماندلبروت مع اضطرابات محلية خفية، والحفاظ على القلب والأقمار الصناعية أثناء السفر.
A música desenha curvas de pontos. Cada batida deixa uma gota e, no silêncio, a tinta fica onde caiu. C limpa o papel.|Music draws curves of dots. Each beat leaves a drop, and when the music stops, the ink stays put. Press C to clear the canvas.|音乐用点绘出曲线。每一拍都落下一滴墨，声音停下时，墨迹留在原处。按 C 清空画布。|संगीत बिंदुओं से वक्र बनाता है। हर ताल एक बूँद छोड़ती है और खामोशी में स्याही वहीं ठहर जाती है। कागज़ साफ़ करने के लिए C दबाएँ।|La música traza curvas de puntos. Cada pulso deja una gota y, en el silencio, la tinta se queda donde cayó. Pulsa C para limpiar el papel.|ترسم الموسيقى منحنيات من النقاط. تترك كل نبضة قطرة، وعند الصمت يبقى الحبر حيث سقط. اضغط على C لمسح الورقة.
Mundo musical com grade quadrada sem diagonais, faces opacas, antialiasing e 24 segundos de histórico.|Musical world with square grid without diagonals, opaque faces, antialiasing and 24 seconds of history.|具有无对角线、不透明面、抗锯齿和 24 秒历史的方形网格的音乐世界。|विकर्णों के बिना वर्गाकार ग्रिड के साथ संगीतमय दुनिया, अपारदर्शी चेहरे, एंटीएलियासिंग और 24 सेकंड का इतिहास।|Mundo musical con cuadrícula sin diagonales, caras opacas, antialiasing y 24 segundos de historia.|عالم موسيقي بشبكة مربعة بدون أقطار ووجوه غير شفافة وحواف و24 ثانية من التاريخ.
Lâminas guiadas pelos graves, memória de rotação, bloom e pequenos ecos nas viradas.|Bass-driven blades, rotation memory, bloom and small echoes on fills.|低音驱动的叶片、旋转记忆、填充上的绽放和小回声。|बास-चालित ब्लेड, रोटेशन मेमोरी, ब्लूम और फिल पर छोटी गूँज।|Aspas impulsadas por graves, memoria de rotación, floración y pequeños ecos en los rellenos.|الشفرات التي تعمل بالجهير، وذاكرة الدوران، والازدهار، والأصداء الصغيرة عند التعبئة.
Releitura do horizonte pontilhado modulado por ondas e espectro.|Waves and the spectrum shape a dotted horizon.|波形与频谱塑造点状地平线。|तरंगें और स्पेक्ट्रम बिंदुओं का क्षितिज बनाते हैं।|Las ondas y el espectro moldean un horizonte de puntos.|تشكّل الأمواج والطيف أفقًا من النقاط.
Roseta em perspectiva, pétalas e cores em transição, com ecos que se abrem e se dissipam.|Rosette in perspective, petals and colors in transition, with echoes that open and dissipate.|玫瑰花结的透视，花瓣和颜色的转变，伴随着开放和消散的回声。|परिप्रेक्ष्य में रोसेट, परिवर्तन में पंखुड़ियाँ और रंग, खुलने और बिखरने वाली गूँज के साथ।|Roseta en perspectiva, pétalos y colores en transición, con ecos que se abren y se disipan.|وردة في المنظور، وبتلات وألوان تمر بمرحلة انتقالية، مع أصداء تتفتح وتتبدد.
Fitas espectrais com rotação, distorção e rastros luminosos em expansão.|Spectral ribbons with rotation, distortion and expanding light trails.|具有旋转、扭曲和扩展光迹的光谱带。|घूर्णन, विरूपण और विस्तारित प्रकाश पथों के साथ वर्णक्रमीय रिबन।|Cintas espectrales con rotación, distorsión y estelas de luz en expansión.|شرائط طيفية ذات مسارات ضوئية دورانية وتشويهية ومتوسعة.
Retrô · Spectrum 98|Retro · Spectrum 98|复古 · Spectrum 98|रेट्रो · Spectrum 98|Retro · Spectrum 98|كلاسيكي · Spectrum 98
Barras de fósforo e picos em queda numa tela CRT com curvatura, scanlines e vinheta.|Phosphor bars and falling peaks on a CRT screen with curvature, scanlines and vignette.|CRT 屏幕上的荧光条和下降峰，带有曲率、扫描线和晕影。|वक्रता, स्कैनलाइन और विगनेट के साथ सीआरटी स्क्रीन पर फॉस्फोर बार और गिरती चोटियाँ।|Barras de fósforo y picos descendentes en una pantalla CRT con curvatura, líneas de exploración y viñetas.|قضبان الفوسفور والقمم المتساقطة على شاشة CRT مع انحناء وخطوط مسح ومقالة صغيرة.
Osciloscópio · bancada analógica|Oscilloscope · analog bench|示波器 · 模拟工作台|ऑसिलोस्कोप · एनालॉग बेंच|Osciloscopio · banco analógico|راسم ذبذبات · منصة تناظرية
Tubo verde com retícula gravada e persistência de fósforo. O disparo na subida estabiliza a forma de onda do áudio.|Green tube with engraved reticle and phosphor persistence. Triggering on the rise stabilizes the audio waveform.|带有雕刻十字线和荧光持久性的绿色管。上升沿触发可稳定音频波形。|उत्कीर्ण रेटिकल और फॉस्फोर दृढ़ता के साथ हरी ट्यूब। वृद्धि पर ट्रिगर करने से ऑडियो तरंग स्थिर हो जाती है।|Tubo verde con retícula grabada y persistencia fósforo. El disparo en aumento estabiliza la forma de onda de audio.|أنبوب أخضر مع شبكاني محفور وثبات الفوسفور. يؤدي التشغيل عند الارتفاع إلى استقرار شكل موجة الصوت.
Osciloscópio · monitor de fase|Oscilloscope · phase monitor|示波器 · 相位监视器|ऑसिलोस्कोप · फ़ेज़ मॉनिटर|Osciloscopio · monitor de fase|راسم ذبذبات · مراقب الطور
Um feixe âmbar desenha a relação entre os canais. Em mono, compara a onda com uma cópia atrasada.|An amber beam draws the relationship between the channels. In mono, compare the waveform to a delayed copy.|琥珀色光束描绘了通道之间的关系。在单声道中，将波形与延迟副本进行比较。|एक एम्बर किरण चैनलों के बीच संबंध बनाती है। मोनो में, तरंगरूप की तुलना विलंबित प्रतिलिपि से करें।|Un haz de color ámbar dibuja la relación entre los canales. En mono, compare la forma de onda con una copia retrasada.|شعاع كهرماني يرسم العلاقة بين القنوات. في الحالة الأحادية، قارن الشكل الموجي بنسخة متأخرة.
Retrô · Osciloscópio CRT|Retro · CRT oscilloscope|复古 · CRT 示波器|रेट्रो · CRT ऑसिलोस्कोप|Retro · osciloscopio CRT|كلاسيكي · راسم CRT
Onda real do áudio com rastros de fósforo. Troque o Modelo para usar a bancada analógica, a janela longa ou o monitor de fase.|The live waveform leaves phosphor trails. Change Model to use the analog bench, long sweep or phase monitor.|实时波形留下荧光余辉。切换模式可使用模拟示波器、长时基或相位监视器。|लाइव ध्वनि तरंग फ़ॉस्फ़र की लकीरें छोड़ती है। एनालॉग बेंच, लंबी स्वीप या फ़ेज़ मॉनिटर के लिए मॉडल बदलें।|La onda en vivo deja rastros de fósforo. Cambia el modelo para usar el banco analógico, el barrido largo o el monitor de fase.|تترك الموجة الحية آثارًا فسفورية. غيّر النموذج لاستخدام راسم الذبذبات التناظري أو المسح الطويل أو مراقب الطور.
Retrô · Vórtice de fósforo|Retro · phosphor vortex|复古 · 磷光漩涡|रेट्रो · फ़ॉस्फ़र भँवर|Retro · vórtice de fósforo|كلاسيكي · دوامة فسفورية
Laços puxados pelo grave deixam espirais de cor com realimentação.|Loops pulled by the bass leave spirals of color with feedback.|由低音拉动的循环留下带有反馈的颜色螺旋。|बेस द्वारा खींचे गए लूप फीडबैक के साथ रंग के सर्पिल छोड़ते हैं।|Los loops tirados por el bajo dejan espirales de color con retroalimentación.|الحلقات التي يتم سحبها بواسطة الجهير تترك حلزونات من الألوان مع ردود الفعل.
Rios cromáticos com memória desfocada, dobras Perlin, glow e centelhas que entram em certas frases.|Chromatic rivers with blurred memory, Perlin folds, glow and sparks that enter certain phrases.|记忆模糊的彩色河流、柏林褶皱、光芒和火花进入某些短语。|धुंधली याददाश्त वाली रंगीन नदियाँ, पर्लिन सिलवटें, चमक और चिंगारी जो कुछ वाक्यांशों में प्रवेश करती हैं।|Ríos cromáticos con memoria borrosa, pliegues de Perlin, brillos y chispas que entran en determinadas frases.|أنهار لونية ذات ذاكرة غير واضحة، طيات بيرلين، وهج وشرارة تدخل في عبارات معينة.
Psicodélico · túnel cromático|Psychedelic · color tunnel|迷幻 · 彩色隧道|साइकेडेलिक · रंग सुरंग|Psicodélico · túnel de color|هلوسي · نفق لوني
Anéis luminosos em perspectiva, dobras fluidas e profundidade que respiram com a música.|Luminous rings in perspective, fluid folds and depth that breathe with the music.|透视中的发光环、流畅的褶皱和与音乐一起呼吸的深度。|परिप्रेक्ष्य में चमकदार छल्ले, तरल तह और गहराई जो संगीत के साथ सांस लेती है।|Anillos luminosos en perspectiva, pliegues fluidos y profundidad que respiran con la música.|حلقات مضيئة في المنظور، وطيات سائلة وعمق يتنفس مع الموسيقى.
Raízes partem de pontos espalhados pelo palco. A amplitude dita a velocidade, e os picos fortes bifurcam os caminhos.|Roots start from points scattered across the stage. Amplitude dictates speed, and strong peaks fork the paths.|根从舞台上分散的点开始。振幅决定速度，强烈的山峰将路径分叉。|जड़ें मंच पर बिखरे हुए बिंदुओं से शुरू होती हैं। आयाम गति निर्धारित करता है, और मजबूत चोटियाँ पथ विभाजित करती हैं।|Las raíces comienzan desde puntos repartidos por el escenario. La amplitud dicta la velocidad y los fuertes picos bifurcan los caminos.|تبدأ الجذور من نقاط منتشرة على خشبة المسرح. السعة تملي السرعة، والقمم القوية تفرعت المسارات.
Fitas de veludo ondulam com a música, entre reflexos rubi e dourados.|Velvet ribbons wave with the music, between ruby and golden reflections.|天鹅绒丝带随着音乐飘动，在红宝石色和金色的倒影之间摇曳。|रूबी और सुनहरे प्रतिबिंबों के बीच मखमली रिबन संगीत के साथ लहराते हैं।|Cintas de terciopelo ondean con la música, entre reflejos rubí y dorados.|تتموج الشرائط المخملية مع الموسيقى، بين انعكاسات الياقوت والذهبي.
Lounge · âmbar e negroni|Lounge · amber and Negroni|休闲 · 琥珀与内格罗尼|लाउंज · अंबर और नेग्रोनी|Lounge · ámbar y negroni|استرخاء · كهرمان ونيغروني
Mergulho lento entre molduras de vidro âmbar, com torção suave e reflexos musicais.|Slow dive between amber glass frames, with gentle twisting and musical reflections.|在琥珀色玻璃框架之间缓慢潜入，伴随着轻微的扭曲和音乐反射。|हल्के घुमाव और संगीतमय प्रतिबिंबों के साथ, एम्बर कांच के फ़्रेमों के बीच धीमी गति से गोता लगाएँ।|Buceo lento entre marcos de vidrio ámbar, con suaves giros y reflejos musicales.|غوص بطيء بين الإطارات الزجاجية الكهرمانية، مع التواء لطيف وانعكاسات موسيقية.
Doze segundos em células de cor: frequência × tempo, com ataques destacados.|Twelve seconds in colored cells: frequency over time, with sound onsets highlighted.|用彩色方格呈现十二秒内的频率变化，并突出声音的起始点。|रंगीन खानों में बारह सेकंड की आवृत्तियाँ, जिनमें ध्वनि की शुरुआत उभरती है।|Doce segundos de frecuencias a lo largo del tiempo en celdas de color, con el inicio de los sonidos resaltado.|تعرض الخلايا الملوّنة الترددات على مدى اثنتي عشرة ثانية، مع إبراز بدايات الأصوات.
Espelhar as nuvens criou uma mandala de 4 a 12 pétalas guiadas pelos graves. As pétalas têm cores vivas e o miolo é mais suave para dar profundidade.|Mirrored clouds form 4 to 12 bass-driven petals. Bright petals and a softer center give depth.|镜像云层形成 4 至 12 片随低音变化的花瓣。鲜艳花瓣和柔和花心营造纵深。|बादलों के प्रतिबिंब से बास पर चलती 4 से 12 पंखुड़ियाँ बनती हैं। चमकीली पंखुड़ियाँ और हल्का केंद्र गहराई देते हैं।|Las nubes reflejadas forman de 4 a 12 pétalos guiados por los graves. Los colores vivos y el centro suave dan profundidad.|تشكّل السحب المنعكسة من 4 إلى 12 بتلة يحركها الجهير. تمنح الألوان الزاهية والمركز الناعم عمقًا.
Mantivemos a composição próxima do original. Os graves impulsionam a viagem, os médios realçam as nuvens e os agudos acendem o halo. Limitamos os passos do shader para evitar manchas pretas.|We kept the original composition. Bass drives flight, mids light the clouds and treble lights the halo. We limited shader steps to avoid black spots.|我们保留原作构图。低音推动飞行，中音点亮云层，高音点亮光环。限制着色器步数以避免黑斑。|मूल संरचना रखी। बास उड़ान, मध्य स्वर बादल और ऊँचे स्वर आभा चलाते हैं। काले धब्बे रोकने के लिए शेडर चरण सीमित किए।|Conservamos la composición original. Los graves impulsan el viaje, los medios iluminan las nubes y los agudos el halo. Limitamos los pasos del shader para evitar manchas negras.|حافظنا على التكوين الأصلي. يدفع الجهير الرحلة وتضيء المتوسطات السحب والحدّة الهالة. حدّدنا خطوات التظليل لتجنب البقع السوداء.
Cinemática|Cinematic|电影感|सिनेमाई|Cinematográfica|سينمائية
Ecos de luz|Light echoes|光回声|प्रकाश की गूँज|Ecos de luz|أصداء الضوء
A câmera atravessa camadas de estrelas e poeira. Os graves lançam ecos de luz pelos filamentos, os médios acendem o gás e os agudos realçam o halo.|The camera flies through layers of stars and dust. Bass sends light echoes along the filaments, mids light up the gas and treble brings out the halo.|镜头穿过层层星光与尘埃。低音让光波沿着丝状结构扩散，中音点亮气体，高音勾勒出光环。|कैमरा तारों और धूल की परतों से गुज़रता है। बास से रोशनी की लहरें तंतुओं में फैलती हैं, मध्य सुर गैस को चमकाते हैं और ऊँचे सुर आभामंडल को उभारते हैं।|La cámara atraviesa capas de estrellas y polvo. Los graves envían ecos de luz por los filamentos, los medios iluminan el gas y los agudos realzan el halo.|تعبر الكاميرا طبقات من النجوم والغبار. ترسل النغمات المنخفضة أصداء الضوء عبر الخيوط، وتضيء النغمات المتوسطة الغاز، وتُبرز النغمات العالية الهالة.
Não foi possível tocar este arquivo. Escolha outro formato ou outra música.|Could not play this file. Try another format or track.|无法播放此文件。请换一种格式或曲目。|फ़ाइल नहीं चली। दूसरा प्रारूप या गाना चुनें।|No se pudo reproducir el archivo. Elige otro formato o canción.|تعذّر تشغيل الملف. اختر صيغة أو مقطعًا آخر.
Aplique as alterações no código antes de ajustar os controles.|Apply code changes before adjusting controls.|请先应用代码更改，再调整控件。|नियंत्रण बदलने से पहले कोड लागू करें।|Aplica los cambios de código antes de ajustar los controles.|طبّق تغييرات الشفرة قبل ضبط عناصر التحكم.
{count} músicas · reprodução em sequência|{count} tracks · sequential playback|{count} 首 · 顺序播放|{count} गाने · क्रम से चलाएँ|{count} canciones · reproducción secuencial|{count} مقاطع · تشغيل متسلسل
Preset local: {name}|Local preset: {name}|本地预设：{name}|स्थानीय प्रीसेट: {name}|Preset local: {name}|إعداد محلي: {name}
Abrir informações e atalhos|Open info and shortcuts|打开介绍和快捷键|जानकारी और शॉर्टकट खोलें|Abrir información y atajos|افتح المعلومات والاختصارات
Escolher a fonte de áudio|Choose an audio source|选择音源|ऑडियो स्रोत चुनें|Elegir la fuente de audio|اختر مصدر الصوت
Silenciar ou ligar o som|Mute or unmute|静音或恢复声音|आवाज़ बंद या चालू करें|Silenciar o activar el sonido|اكتم الصوت أو أعد تشغيله
Ajustar o volume|Adjust volume|调节音量|आवाज़ की मात्रा बदलें|Ajustar el volumen|اضبط مستوى الصوت
Avançar ou voltar na faixa|Seek within the track|跳到曲目的其他位置|गाने में आगे या पीछे जाएँ|Avanzar o retroceder en la pista|تنقّل داخل المقطع
Compartilhar o áudio do computador|Share computer audio|共享电脑音频|कंप्यूटर का ऑडियो शेयर करें|Compartir el audio del equipo|شارك صوت الكمبيوتر
Usar o microfone|Use your microphone|使用麦克风|माइक्रोफ़ोन इस्तेमाल करें|Usar el micrófono|استخدم الميكروفون
Abrir opções de música local|Open local music options|打开本地音乐选项|स्थानीय संगीत के विकल्प खोलें|Abrir opciones de música local|افتح خيارات الموسيقى المحلية
Escolher arquivos de música|Choose music files|选择音乐文件|संगीत फ़ाइलें चुनें|Elegir archivos de música|اختر ملفات موسيقى
Escolher uma pasta de músicas|Choose a music folder|选择音乐文件夹|संगीत का फ़ोल्डर चुनें|Elegir una carpeta de música|اختر مجلد موسيقى
Sintonizar uma rádio aleatória|Tune in to a random station|收听随机电台|कोई भी रेडियो स्टेशन सुनें|Sintonizar una emisora al azar|استمع إلى محطة عشوائية
Abrir o site da rádio|Open the station website|打开电台网站|स्टेशन की वेबसाइट खोलें|Abrir el sitio de la emisora|افتح موقع المحطة
Sintonizar esta rádio|Tune in to this station|收听这个电台|यह रेडियो स्टेशन सुनें|Sintonizar esta emisora|استمع إلى هذه المحطة
Tocar esta música|Play this track|播放这首曲目|यह गाना चलाएँ|Reproducir esta pista|شغّل هذا المقطع
Escolher uma música de exemplo|Choose a sample track|选择示例曲目|एक उदाहरण गीत चुनें|Elegir una pista de ejemplo|اختر مقطعًا تجريبيًا
Abrir a biblioteca de visuais|Open the visuals library|打开视觉效果库|दृश्यों की लाइब्रेरी खोलें|Abrir la biblioteca de visuales|افتح مكتبة المؤثرات البصرية
Misturar visuais na troca|Blend visuals during transitions|切换时混合视觉效果|बदलते समय दृश्यों को मिलाएँ|Mezclar visuales durante la transición|امزج التأثيرات عند الانتقال
Escolher quando trocar de visual|Choose when visuals change|选择画面切换时机|चुनें कि दृश्य कब बदलें|Elegir cuándo cambiar de visual|اختر وقت تبديل المؤثرات
Abrir ajustes do visual|Open visual settings|打开视觉效果设置|दृश्य की सेटिंग्स खोलें|Abrir ajustes del visual|افتح إعدادات العرض البصري
Dispensar os atalhos na tela|Dismiss on-screen shortcuts|关闭屏幕上的快捷键提示|स्क्रीन से शॉर्टकट हटाएँ|Ocultar los atajos en pantalla|أخفِ الاختصارات المعروضة على الشاشة
Ver créditos do visual|View visual credits|查看视觉效果署名|दृश्य का श्रेय देखें|Ver créditos del visual|اطّلع على اعتمادات العرض
Escolher a cor do palco|Choose the stage color|选择舞台颜色|मंच का रंग चुनें|Elegir el color del escenario|اختر لون المسرح
Escolher saturação e brilho|Choose saturation and brightness|选择饱和度和亮度|संतृप्ति और चमक चुनें|Elegir saturación y brillo|اختر التشبع والسطوع
Aplicar esta cor|Apply this color|应用此颜色|यह रंग लगाएँ|Aplicar este color|طبّق هذا اللون
Aplicar esta variação|Apply this variation|应用此变体|यह बदलाव लागू करें|Aplicar esta variante|طبّق هذا التنويع
Ajustar a velocidade do movimento|Adjust motion speed|调节运动速度|गति बदलें|Ajustar la velocidad del movimiento|اضبط سرعة الحركة
Ajustar qualidade e desempenho|Adjust quality and performance|调节画质和性能|गुणवत्ता और प्रदर्शन समायोजित करें|Ajustar calidad y rendimiento|اضبط الجودة والأداء
Aumentar ou reduzir a resposta ao som|Increase or decrease audio response|增强或减弱声音响应|ध्वनि की प्रतिक्रिया घटाएँ या बढ़ाएँ|Aumentar o reducir la respuesta al sonido|زد استجابة العرض للصوت أو خفّضها
Suavizar a resposta ao som|Smooth the audio response|平滑声音响应|ध्वनि की प्रतिक्रिया को सहज बनाएँ|Suavizar la respuesta al sonido|اجعل الاستجابة للصوت أكثر سلاسة
Ver onda e frequências do áudio|View waveform and frequencies|查看波形和频率|ध्वनि की तरंग और आवृत्तियाँ देखें|Ver la onda y las frecuencias del audio|اعرض موجة الصوت وتردداته
Testar com som sintético|Test with synthetic sound|用合成声音测试|कृत्रिम ध्वनि से जाँचें|Probar con sonido sintético|اختبر بصوت اصطناعي
Executar o código do visual|Run the visual's code|运行视觉效果代码|दृश्य का कोड चलाएँ|Ejecutar el código del visual|شغّل شفرة العرض البصري
Editar o código do visual|Edit the visual's code|编辑视觉效果代码|दृश्य का कोड संपादित करें|Editar el código del visual|عدّل شفرة العرض البصري
Carregar este visual|Load this visual|加载此画面|यह दृश्य लोड करें|Cargar este visual|حمّل هذا العرض البصري
Incluir na troca automática|Include in automatic rotation|加入自动轮换|स्वचालित क्रम में जोड़ें|Incluir en la rotación automática|أدرج هذا العرض في التبديل التلقائي
Começar o tutorial|Start the tutorial|开始教程|ट्यूटोरियल शुरू करें|Iniciar el tutorial|ابدأ الدرس
Continuar o tutorial|Continue the tutorial|继续教程|ट्यूटोरियल जारी रखें|Continuar el tutorial|تابع الدرس
Pular o tutorial|Skip the tutorial|跳过教程|ट्यूटोरियल छोड़ें|Saltar el tutorial|تخطَّ الدرس
Experimentar outro estilo|Try another style|试试其他风格|दूसरी शैली आज़माएँ|Probar otro estilo|جرّب نمطًا آخر
Recusar cookies de medição|Decline analytics cookies|拒绝分析 Cookie|विश्लेषण कुकी अस्वीकार करें|Rechazar cookies de medición|ارفض ملفات تعريف الارتباط التحليلية
Permitir cookies de medição|Allow analytics cookies|接受分析 Cookie|विश्लेषण कुकी की अनुमति दें|Permitir cookies de medición|اسمح بملفات تعريف الارتباط التحليلية
Trocar a fonte de captura|Switch capture source|切换捕获来源|कैप्चर का स्रोत बदलें|Cambiar la fuente de captura|بدّل مصدر الالتقاط
Desconectar a captura de áudio|Disconnect audio capture|断开音频捕获|ऑडियो कैप्चर डिस्कनेक्ट करें|Desconectar la captura de audio|افصل التقاط الصوت
Recolher seção|Collapse section|收起区块|सेक्शन समेटें|Contraer sección|اطوِ القسم
Expandir seção|Expand section|展开区块|सेक्शन खोलें|Expandir sección|وسّع القسم
Abrir em nova aba|Open in a new tab|在新标签页打开|नए टैब में खोलें|Abrir en una pestaña nueva|افتح في علامة تبويب جديدة
Abrir link|Open link|打开链接|लिंक खोलें|Abrir enlace|افتح الرابط
Escolher {name}|Choose {name}|选择{name}|{name} चुनें|Elegir {name}|اختر {name}
Ajustar {name}|Adjust {name}|调节{name}|{name} समायोजित करें|Ajustar {name}|اضبط {name}
Alternar {name}|Toggle {name}|切换{name}|{name} चालू या बंद करें|Alternar {name}|بدّل {name}
Editar {name}|Edit {name}|编辑{name}|{name} संपादित करें|Editar {name}|عدّل {name}
opção|an option|选项|कोई विकल्प|una opción|خيارًا
valor|value|数值|मान|valor|القيمة
Filtrar a lista|Filter the list|筛选列表|सूची फ़िल्टर करें|Filtrar la lista|صفِّ القائمة
Escolher arquivos|Choose files|选择文件|फ़ाइलें चुनें|Elegir archivos|اختر الملفات
Ativar opção|Activate option|启用选项|विकल्प चालू करें|Activar opción|فعّل الخيار
Use música do aparelho, rádios, microfone ou áudio do computador.|Use music from your device, radio, your mic, or computer audio.|可使用设备上的音乐、电台、麦克风或电脑音频。|डिवाइस का संगीत, रेडियो, माइक्रोफ़ोन या कंप्यूटर का ऑडियो इस्तेमाल करें।|Usa música de tu dispositivo, radio, el micrófono o el audio del equipo.|استخدم الموسيقى من جهازك أو الراديو أو الميكروفون أو صوت الكمبيوتر.
Arraste no celular ou role a roda do mouse aqui para mudar o volume.|Drag on touchscreens or scroll here to adjust volume.|在触屏上拖动，或在这里滚动鼠标滚轮来调节音量。|टचस्क्रीन पर खींचें या यहाँ स्क्रोल करके आवाज़ बदलें।|Arrastra en la pantalla táctil o usa aquí la rueda del ratón para ajustar el volumen.|اسحب على شاشة اللمس أو مرّر عجلة الفأرة هنا لضبط مستوى الصوت.
Explore as prévias e escolha os visuais da sua sessão.|Explore previews and choose the visuals for your session.|浏览预览，为这次播放选择视觉效果。|प्रीव्यू देखें और अपने सेशन के दृश्य चुनें।|Explora las vistas previas y elige los visuales de tu sesión.|تصفّح المعاينات واختر المؤثرات البصرية لجلستك.
Em visuais compatíveis, alterna entre modelos e efeitos do próprio visual a cada poucos segundos, com transições suaves.|In supported visuals, smoothly cycles through the current visual’s models and effects every few seconds.|在支持的视觉效果中，每隔几秒平滑切换当前画面的模型和特效。|समर्थित दृश्यों में हर कुछ सेकंड में उसी दृश्य के मॉडल और इफ़ेक्ट धीरे से बदलते हैं।|En visuales compatibles, alterna suavemente entre los modelos y efectos del mismo visual cada pocos segundos.|في العروض المتوافقة، يبدّل بسلاسة بين نماذج ومؤثرات العرض الحالي كل بضع ثوانٍ.
Volta ao modelo e aos efeitos que você escolheu.|Returns to your chosen model and effects.|恢复你选定的模型和特效。|आपके चुने हुए मॉडल और इफ़ेक्ट पर वापस जाता है।|Vuelve al modelo y a los efectos que elegiste.|يعود إلى النموذج والمؤثرات التي اخترتها.
Fixe o visual ou troque por tempo, faixa ou viradas da música.|Keep one visual or switch on a timer, by track, or as the music changes.|可固定画面，也可按时间、曲目或音乐的变化切换。|एक दृश्य रखें या समय, गाने या संगीत में बदलाव के साथ बदलें।|Fija el visual o cámbialo por tiempo, por pista o cuando cambie la música.|ثبّت العرض أو بدّله حسب الوقت أو المقطع أو تغيّرات الموسيقى.
Sorteia visuais da sessão no intervalo escolhido.|Picks random visuals from your session at the chosen interval.|按选定的间隔随机播放本次会话中的视觉效果。|चुने हुए अंतराल पर सेशन से कोई दृश्य चुनता है।|Elige visuales al azar de tu sesión con el intervalo seleccionado.|يختار عروضًا عشوائية من جلستك وفق الفاصل المحدد.
Mantém o visual atual até você retomar a sequência.|Keeps the current visual until you resume cycling.|保留当前画面，直到你恢复轮换。|जब तक आप क्रम फिर से शुरू न करें, मौजूदा दृश्य बना रहता है।|Mantiene el visual actual hasta que reanudes la secuencia.|يثبّت العرض الحالي إلى أن تستأنف التبديل.
Mude cores, movimento e resposta ao som.|Change colors, motion, and how the visual reacts to sound.|调整颜色、运动和画面对声音的响应。|रंग, गति और ध्वनि पर दृश्य की प्रतिक्रिया बदलें।|Cambia los colores, el movimiento y la respuesta al sonido.|غيّر الألوان والحركة واستجابة العرض للصوت.
Mantém os controles na tela enquanto você assiste.|Keeps the controls on screen while you watch.|观看时始终显示控件。|देखते समय कंट्रोल स्क्रीन पर बने रहते हैं।|Mantiene los controles en pantalla mientras miras.|يبقي عناصر التحكم على الشاشة أثناء المشاهدة.
Os controles voltam a sumir quando você para de interagir.|Controls hide again when you stop interacting.|停止操作后，控件会再次隐藏。|जब आप इस्तेमाल करना बंद करते हैं, तो कंट्रोल फिर छिप जाते हैं।|Los controles vuelven a ocultarse cuando dejas de interactuar.|تختفي عناصر التحكم مجددًا عند التوقف عن التفاعل.
As alterações do editor aparecem no palco.|Updates the stage with your changes from the editor.|将编辑器中的更改应用到舞台。|एडिटर में किए बदलाव मंच पर दिखते हैं।|Muestra en el escenario los cambios del editor.|يعرض تعديلات المحرّر على المسرح.
Enter|Enter|回车|Enter|Intro|إدخال
As cores do visual atual percorrem o arco-íris a cada 16 segundos.|The current visual’s colors cycle through the rainbow every 16 seconds.|当前画面的颜色每 16 秒循环一次，依次变换为彩虹色。|मौजूदा दृश्य के रंग हर 16 सेकंड में इंद्रधनुष के रंगों का एक चक्कर पूरा करते हैं।|Los colores del visual actual recorren el arcoíris cada 16 segundos.|تتدرّج ألوان العرض الحالي عبر ألوان قوس قزح كل 16 ثانية.
Para mostrar os controles de novo, clique, mova o mouse um pouco mais ou pressione H.|To bring the controls back, click, move the mouse a little farther or press H.|要重新显示控件，请点击、将鼠标多移动一点或按 H。|कंट्रोल फिर से दिखाने के लिए क्लिक करें, माउस थोड़ा और हिलाएँ या H दबाएँ।|Para volver a ver los controles, haz clic, mueve el ratón un poco más o pulsa H.|لإظهار عناصر التحكم مجددًا، انقر أو حرّك الماوس مسافة أطول قليلًا أو اضغط على H.
Toque no visual para mostrar os controles de novo.|Tap the visual to bring the controls back.|轻触画面即可重新显示控件。|कंट्रोल फिर से दिखाने के लिए दृश्य पर टैप करें।|Toca el visual para volver a ver los controles.|اضغط على المشهد لإظهار عناصر التحكم مجددًا.
Restaura o padrão do visual e os ajustes de palco usados ao abri-lo. O som não muda.|Restores the default visual and the stage settings you had when you opened it. Sound stays the same.|恢复默认画面和打开时的舞台设置。声音保持不变。|डिफ़ॉल्ट दृश्य और उसे खोलते समय की स्टेज सेटिंग बहाल करता है। आवाज़ नहीं बदलती।|Restaura el visual predeterminado y los ajustes del escenario que tenías al abrirlo. El sonido se mantiene.|يستعيد المشهد الافتراضي وإعدادات المسرح التي كانت مفعّلة عند فتحه. يبقى الصوت كما هو.
Passe o mouse para experimentar. Clique ou toque para manter o ciclo de cores.|Hover to preview the effect. Click or tap to keep the colors cycling.|悬停即可预览效果。点击或轻触可让颜色持续循环。|असर देखने के लिए माउस ऊपर ले जाएँ। रंगों का चक्र जारी रखने के लिए क्लिक या टैप करें।|Pasa el ratón para previsualizar el efecto. Haz clic o toca para mantener el ciclo de colores.|مرّر المؤشر لمعاينة التأثير. انقر أو المس لاستمرار تبدّل الألوان.
Toque para ativar o ciclo de cores. Escolha Original para sair desse efeito.|Tap to start the color cycle. Choose Original to leave the effect.|轻触即可启动颜色循环。选择“原始”可退出该效果。|रंगों का चक्र शुरू करने के लिए टैप करें। असर हटाने के लिए मूल चुनें।|Toca para activar el ciclo de colores. Elige Original para salir del efecto.|المس لبدء تبدّل الألوان. اختر «الأصلي» للخروج من التأثير.
Na seção Troca automática, marque quais visuais entram na sequência.|Open Auto-switching to choose which visuals are included in the rotation.|在“自动切换”区块中，勾选要加入轮换的视觉效果。|स्वचालित बदलाव वाले सेक्शन में चुनें कि क्रम में कौन-से दृश्य शामिल हों।|En Cambio automático, marca qué visuales quieres incluir en la rotación.|افتح قسم التبديل التلقائي لاختيار العروض التي تدخل في التناوب.
Aumente o ganho se o visual mal reage a sons baixos. Use o controle de volume para mudar o que você ouve.|Raise the gain if the visual barely reacts to quiet sounds. Use volume to change what you hear.|如果画面对轻声反应不明显，可以提高增益。要改变听到的音量，请使用音量控件。|अगर दृश्य धीमी आवाज़ पर मुश्किल से प्रतिक्रिया दे, तो गेन बढ़ाएँ। सुनाई देने वाली आवाज़ बदलने के लिए वॉल्यूम इस्तेमाल करें।|Sube la ganancia si el visual apenas reacciona a sonidos bajos. Usa el volumen para cambiar lo que oyes.|ارفع الكسب إذا كان العرض بالكاد يستجيب للأصوات الهادئة. استخدم مستوى الصوت لتغيير ما تسمعه.
Valores altos suavizam as mudanças rápidas no espectro. Valores baixos acompanham melhor as batidas.|Higher values smooth out quick changes in the spectrum. Lower values track beats more closely.|较高的值会平滑频谱的快速变化。较低的值能更紧密地跟随节拍。|ऊँचे मान स्पेक्ट्रम के तेज़ बदलावों को नरम करते हैं। कम मान बीट को ज़्यादा करीब से पकड़ते हैं।|Los valores altos suavizan los cambios rápidos del espectro. Los bajos siguen el ritmo con más precisión.|تخفّف القيم الأعلى التغيّرات السريعة في الطيف. وتتابع القيم الأقل الإيقاع عن كثب.
Viajante|Traveler|旅行者|यात्री|Viajero|مسافر
Com personagem|With character|有角色|पात्र के साथ|Con personaje|مع شخصية
Somente paisagem|Landscape only|仅风景|केवल परिदृश्य|Solo paisaje|المناظر الطبيعية فقط
Paisagem inicial|Starting landscape|初始风景|प्रारंभिक परिदृश्य|Paisaje inicial|المشهد الأول
Floresta na neblina|Misty forest|雾林|कोहरे का जंगल|Bosque neblinoso|غابة ضبابية
Floresta bioluminescente|Bioluminescent forest|生物荧光森林|जैवदीप्त जंगल|Bosque bioluminiscente|غابة مضيئة حيويًا
Complexo industrial|Industrial complex|工业区|औद्योगिक परिसर|Complejo industrial|مجمع صناعي
Deserto monumental|Monumental desert|宏伟沙漠|विशाल रेगिस्तान|Desierto monumental|صحراء عظيمة
Montanhas chinesas|Chinese mountains|中国山脉|चीनी पर्वत|Montañas chinas|جبال صينية
Ruínas de guerra|War ruins|战争遗迹|युद्ध के खंडहर|Ruinas de guerra|أطلال الحرب
Mundo glacial|Glacial world|冰川世界|हिमानी दुनिया|Mundo glacial|عالم جليدي
Fábrica automatizada|Automated factory|自动化工厂|स्वचालित कारखाना|Fábrica automatizada|مصنع آلي
A Fábrica|The Factory|工厂|कारखाना|La Fábrica|المصنع
Uma fábrica automatizada muda com a música e atravessa o dia e a noite.|An automated factory changes with the music as day turns into night.|自动化工厂随音乐变化，经历昼夜交替。|स्वचालित कारखाना संगीत के साथ बदलता है और दिन से रात में प्रवेश करता है।|Una fábrica automatizada cambia con la música mientras el día da paso a la noche.|يتغيّر مصنع آلي مع الموسيقى فيما يتحوّل النهار إلى ليل.
Fábrica|Factory|工厂|कारखाना|Fábrica|المصنع
Ajuste a atividade da fábrica e o ciclo de luz.|Adjust factory activity and the lighting cycle.|调节工厂活动和光照周期。|कारखाने की गतिविधि और रोशनी का चक्र समायोजित करें।|Ajusta la actividad de la fábrica y el ciclo de luz.|اضبط نشاط المصنع ودورة الإضاءة.
Densidade da fábrica|Factory density|工厂密度|कारखाने का घनत्व|Densidad de la fábrica|كثافة المصنع
Ajusta a presença da indústria na paisagem. Em 0×, só aparece a floresta.|Controls how much industry covers the landscape. At 0×, only the forest is visible.|调节景观中的工业设施密度。设为 0× 时只显示森林。|दृश्य में उद्योग की मौजूदगी तय करता है। 0× पर सिर्फ़ जंगल दिखता है।|Ajusta la presencia de la industria en el paisaje. A 0× solo se ve el bosque.|يتحكّم في مدى انتشار المنشآت الصناعية في المشهد. عند 0× لا تظهر سوى الغابة.
Frequência de ataques|Attack frequency|袭击频率|हमलों की आवृत्ति|Frecuencia de ataques|معدّل الهجمات
Ajusta a frequência com que surgem inimigos.|Adjusts how often enemies appear.|调节敌人出现的频率。|तय करता है कि दुश्मन कितनी बार दिखाई दें।|Ajusta la frecuencia con la que aparecen enemigos.|يضبط وتيرة ظهور الأعداء.
Robôs da fábrica|Factory robots|工厂机器人|कारखाने के रोबोट|Robots de la fábrica|روبوتات المصنع
Ajusta a atividade dos robôs da fábrica.|Adjusts the activity of the factory robots.|调节工厂机器人的活动程度。|कारखाने के रोबोटों की गतिविधि समायोजित करता है।|Ajusta la actividad de los robots de la fábrica.|يضبط نشاط روبوتات المصنع.
Poluição industrial|Industrial pollution|工业污染|औद्योगिक प्रदूषण|Contaminación industrial|التلوّث الصناعي
Ajusta a intensidade da fumaça industrial.|Adjusts the intensity of industrial smoke.|调节工业烟雾的浓度。|औद्योगिक धुएँ की तीव्रता समायोजित करता है।|Ajusta la intensidad del humo industrial.|يضبط كثافة الدخان الصناعي.
Velocidade do ciclo dia e noite|Day–night cycle speed|昼夜循环速度|दिन-रात के चक्र की गति|Velocidad del ciclo día-noche|سرعة دورة الليل والنهار
Em 1×, um dia completo dura oito minutos. Em 0×, a iluminação fica fixa.|At 1×, a full day lasts eight minutes. At 0×, the lighting stays fixed.|设为 1× 时，一个完整的昼夜为八分钟。设为 0× 时，光照保持不变。|1× पर एक पूरा दिन आठ मिनट का होता है। 0× पर रोशनी स्थिर रहती है।|A 1×, un día completo dura ocho minutos. A 0×, la iluminación se mantiene fija.|عند 1× يستغرق اليوم الكامل ثماني دقائق. وعند 0× تبقى الإضاءة ثابتة.
Eventos raros|Rare events|罕见事件|दुर्लभ घटनाएँ|Eventos poco frecuentes|أحداث نادرة
Ajusta a frequência dos eventos raros.|Adjusts how often rare events occur.|调节罕见事件发生的频率。|तय करता है कि दुर्लभ घटनाएँ कितनी बार होती हैं।|Ajusta la frecuencia con la que ocurren eventos poco frecuentes.|يضبط وتيرة وقوع الأحداث النادرة.
Maré de vidro|Glass tide|琉璃潮汐|काँच की लहरें|Marea de cristal|مد زجاجي
Observatório abissal|Abyssal observatory|深海观测站|गहरे सागर की वेधशाला|Observatorio abisal|مرصد الأعماق
Cidade de papel|Paper town|纸城|कागज़ का शहर|Ciudad de papel|مدينة ورقية
Modo de viagem|Travel mode|旅行模式|यात्रा मोड|Modo de viaje|وضع الرحلة
Permanecer|Stay|停留|यहीं रहें|Permanecer|البقاء
Sequência personalizada|Custom sequence|自定义序列|कस्टम क्रम|Secuencia personalizada|تسلسل مخصص
Tempo por paisagem|Time per landscape|每个风景的时长|प्रति परिदृश्य समय|Tiempo por paisaje|مدة كل مشهد
Personagem|Character|角色|पात्र|Personaje|الشخصية
Masculino|Male|男性|पुरुष|Masculino|ذكر
Feminino|Female|女性|महिला|Femenino|أنثى
Neutro|Neutral|中性|तटस्थ|Neutro|محايد
Alien|Alien|外星人|एलियन|Alienígena|فضائي
Atuação|Performance|表演|अभिनय|Actuación|الأداء
Contemplação|Contemplation|沉思|चिंतन|Contemplación|تأمل
Desespero|Despair|绝望|निराशा|Desesperación|يأس
Puxando|Pulling|拉动|खींचना|Tirando|يسحب
Empurrando|Pushing|推动|धकेलना|Empujando|يدفع
Carregando|Carrying|搬运|उठाकर ले जाना|Cargando|يحمل
Pensativo|Pensive|沉思状|विचारमग्न|Pensativo|متفكر
Medo|Fear|恐惧|डर|Miedo|خوف
Fuga|Escape|逃离|बच निकलना|Huida|هروب
Recuperando o fôlego|Catching breath|恢复呼吸|साँस सँभालना|Recuperando el aliento|يستعيد أنفاسه
Caminhada exausta|Exhausted walk|疲惫行走|थकी हुई चाल|Caminata agotada|مشي مرهق
Recuperando o equilíbrio|Regaining balance|恢复平衡|संतुलन सँभालना|Recuperando el equilibrio|يستعيد توازنه
Alívio|Relief|释然|राहत|Alivio|ارتياح
Segundo fôlego|Second wind|恢复精力|नई ऊर्जा|Segundo aliento|قوة متجددة
Trote|Jogging|慢跑|हल्की दौड़|Trote|هرولة
Fuga máxima|Maximum sprint|全速逃跑|अधिकतम तेज़ दौड़|Huida a máxima velocidad|أقصى سرعة للهرب
Ritmo do viajante|Traveler’s pace|旅人步调|यात्री की चाल|Ritmo del viajero|وتيرة المسافر
Passeio contemplativo|Leisurely stroll|悠闲漫步|धीमी सैर|Paseo contemplativo|نزهة هادئة
Caminhada|Walking|步行|पैदल चलना|Caminata|المشي
Corrida|Running|跑步|दौड़ना|Carrera|الجري
Seguir a música|Follow the music|跟随音乐|संगीत का अनुसरण करें|Seguir la música|اتباع الموسيقى
2 minutos|2 minutes|2分钟|2 मिनट|2 minutos|دقيقتان
Infinito|Infinite|无限|अनंत|Infinito|لا نهاية
Próxima paisagem|Next landscape|下一个风景|अगला परिदृश्य|Siguiente paisaje|المشهد التالي
Escolher paisagem|Choose landscape|选择风景|परिदृश्य चुनें|Elegir paisaje|اختر المشهد
Sequência|Sequence|序列|क्रम|Secuencia|تسلسل
Paisagem|Landscape|风景|परिदृश्य|Paisaje|مشهد طبيعي
Adicionar à rota|Add to route|添加到路线|मार्ग में जोड़ें|Añadir a la ruta|إضافة إلى المسار
Mover para cima|Move up|上移|ऊपर ले जाएँ|Subir|تحريك لأعلى
Mover para baixo|Move down|下移|नीचे ले जाएँ|Bajar|تحريك لأسفل
Remover da rota|Remove from route|从路线移除|मार्ग से हटाएँ|Quitar de la ruta|إزالة من المسار
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  // Music credits, live diagnostics and stage prompts.
  for (const row of `
Ruído marrom|Brown noise|棕噪声|ब्राउन नॉइज़|Ruido marrón|ضوضاء بنية
Ruído rosa|Pink noise|粉红噪声|पिंक नॉइज़|Ruido rosa|ضوضاء وردية
Ruído branco|White noise|白噪声|व्हाइट नॉइज़|Ruido blanco|ضوضاء بيضاء
Composição de Gabriel Saraiva|Composed by Gabriel Saraiva|Gabriel Saraiva 作曲|संगीतकार Gabriel Saraiva|Composición de Gabriel Saraiva|من تأليف Gabriel Saraiva
Funk · synth-pop · 128 BPM|Funk · synth-pop · 128 BPM|放克 · 合成器流行 · 128 BPM|फ़ंक · सिंथ-पॉप · 128 BPM|Funk · synth-pop · 128 BPM|فانك · سينث بوب · 128 BPM
Rock|Rock|摇滚|रॉक|Rock|روك
SILENCE|SILENCE|静音|मौन|SILENCIO|صمت
{source} · GRAVE {bass} · MÉDIO {mid} · AGUDO {treble} · RMS {rms}|{source} · BASS {bass} · MIDS {mid} · TREBLE {treble} · RMS {rms}|{source} · 低频 {bass} · 中频 {mid} · 高频 {treble} · RMS {rms}|{source} · बास {bass} · मिड {mid} · ट्रेबल {treble} · RMS {rms}|{source} · GRAVES {bass} · MEDIOS {mid} · AGUDOS {treble} · RMS {rms}|{source} · جهير {bass} · متوسط {mid} · حاد {treble} · RMS {rms}
Preset carregado e salvo neste navegador.|Preset loaded and saved in this browser.|已加载预设并保存在此浏览器中。|प्रीसेट लोड करके इस ब्राउज़र में सहेजा गया।|Preset cargado y guardado en este navegador.|تم تحميل الإعداد المسبق وحفظه في هذا المتصفح.
Presets carregados e salvos neste navegador: {count}.|Presets loaded and saved in this browser: {count}.|已加载并在此浏览器中保存 {count} 个预设。|इस ब्राउज़र में लोड और सहेजे गए प्रीसेट की संख्या: {count}।|Presets cargados y guardados en este navegador: {count}.|عدد الإعدادات المسبقة التي حُمّلت وحُفظت في هذا المتصفح: {count}.
O contexto WebGL foi perdido durante a compilação.|The WebGL context was lost during compilation.|编译时丢失了 WebGL 上下文。|कंपाइल करते समय WebGL कॉन्टेक्स्ट खो गया।|Se perdió el contexto de WebGL durante la compilación.|فُقد سياق WebGL أثناء التجميع.
Falha ao preparar o programa WebGL.|Couldn’t set up the WebGL program.|无法初始化 WebGL 程序。|WebGL प्रोग्राम तैयार नहीं हो सका।|No se pudo preparar el programa WebGL.|تعذّر إعداد برنامج WebGL.
Falha ao compilar o shader.|Couldn’t compile the shader.|着色器编译失败。|शेडर कंपाइल नहीं हो सका।|No se pudo compilar el shader.|تعذّر تجميع المظلّل.
Intervalo inválido em {name}|Invalid range for {name}|{name} 的范围无效|{name} की सीमा अमान्य है|Intervalo no válido para {name}|نطاق غير صالح للمتغيّر {name}
Opções inválidas em {name}|Invalid options for {name}|{name} 的选项无效|{name} के विकल्प अमान्य हैं|Opciones no válidas para {name}|خيارات غير صالحة للمتغيّر {name}
Use uniform float nome; // @slider mínimo máximo passo valor|Use uniform float name; // @slider min max step value|使用 uniform float name; // @slider 最小值 最大值 步长 当前值|इस प्रारूप का इस्तेमाल करें: uniform float name; // @slider न्यूनतम अधिकतम चरण मान|Usa uniform float nombre; // @slider mínimo máximo paso valor|استخدم ‎uniform float name; // @slider‎ ثم الحد الأدنى والأقصى والخطوة والقيمة
AGORA|NOW|现在|अभी|AHORA|الآن
MUNDO MUSICAL|MUSICAL WORLD|音乐世界|संगीत की दुनिया|MUNDO MUSICAL|عالم الموسيقى
mouse: gira o polarizador · N / clique: outra tensão|Move the mouse to rotate the polarizer · N or click to change the stress|移动鼠标旋转偏振片 · 按 N 或点击改变应力|माउस से पोलराइज़र घुमाएँ · तनाव बदलने के लिए N दबाएँ या क्लिक करें|Ratón para girar el polarizador · N o clic para cambiar la tensión|حرّك الماوس لتدوير المستقطب · اضغط N أو انقر لتغيير الإجهاد
N / clique: outro pano · a agulha puxa o fio a cada ponto|N or click for new fabric · The needle pulls the thread with every stitch|按 N 或点击更换布料 · 每缝一针，针都会拉动线|कपड़ा बदलने के लिए N दबाएँ या क्लिक करें · हर टाँके के साथ सुई धागा खींचती है|N o clic para cambiar la tela · La aguja tira del hilo en cada puntada|اضغط N أو انقر لتغيير القماش · تسحب الإبرة الخيط مع كل غرزة
clique: move a fonte · W: linhas / pontos · waveform: relevo|Click to move the source · W for lines or dots · The waveform shapes the surface|点击移动波源 · 按 W 切换线条和点 · 波形决定起伏|क्लिक से स्रोत खिसकाएँ · W से रेखाएँ या बिंदु चुनें · तरंग से सतह बदलती है|Clic para mover la fuente · W alterna líneas y puntos · La onda da forma al relieve|انقر لتحريك المصدر · بدّل بين الخطوط والنقاط بمفتاح W · الموجة تشكّل التضاريس
mouse pressionado: dedilhar · seis faixas excitam seis cordas|Hold the mouse button to strum · Six frequency bands drive six strings|按住鼠标拨弦 · 六个频段分别带动六根琴弦|तार छेड़ने के लिए माउस दबाए रखें · छह फ़्रीक्वेंसी बैंड छह तारों को हिलाते हैं|Mantén pulsado el ratón para rasguear · Seis bandas hacen vibrar seis cuerdas|اضغط مطولًا بالماوس للعزف · ستة نطاقات ترددية تحرّك ستة أوتار
C / clique: paleta do estofado|C or click to change the upholstery colors|按 C 或点击切换面料配色|कपड़े के रंग बदलने के लिए C दबाएँ या क्लिक करें|C o clic para cambiar los colores del tapizado|اضغط C أو انقر لتغيير ألوان التنجيد
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  // Additional visuals and credits.
  for (const row of `
Qualidade reduzida para manter a fluidez|Quality reduced for smoother playback|已降低画质以保持流畅|दृश्य को सुचारू रखने के लिए गुणवत्ता घटाई गई|Se ha reducido la calidad para mantener la fluidez|خُفّضت الجودة للحفاظ على سلاسة العرض
Cais de uma lasca|A splinter’s landing|木片的码头|एक किरच का घाट|El muelle de una astilla|رصيف شظيّة
Uma lasca salta antes da queda. O som escolhe a passagem entre os cais de cobre.|A splinter leaps before it falls. The music picks a path between the copper piers.|木片在坠落前跃起。音乐在铜制码头间选出一条路。|एक किरच गिरने से पहले उछलती है। संगीत ताँबे के घाटों के बीच रास्ता चुनता है।|Una astilla salta antes de caer. La música elige el camino entre los muelles de cobre.|تقفز شظيّة قبل سقوطها. تختار الموسيقى طريقها بين الأرصفة النحاسية.
A quinta fundição|The fifth foundry|第五铸造厂|पाँचवीं ढलाईशाला|La quinta fundición|المسبك الخامس
82 mundos nas bocas de uma máquina planetária. Siga o aro de cobre.|82 worlds lie inside the openings of a planetary machine. Follow the copper ring.|行星机器的入口通往 82 个世界。跟着铜环前进。|एक विशाल ग्रहीय मशीन के द्वारों में 82 दुनिया छिपी हैं। ताँबे के छल्ले का पीछा करें।|82 mundos se abren en las bocas de una máquina planetaria. Sigue el aro de cobre.|عند فتحات آلة كوكبية تجد 82 عالمًا. اتبع الحلقة النحاسية.
MilkDrop Lab · catálogo|MilkDrop Lab · catalog|MilkDrop Lab · 目录|MilkDrop Lab · कैटलॉग|MilkDrop Lab · catálogo|MilkDrop Lab · الكتالوج
Criado no MilkDrop Lab|Created in MilkDrop Lab|在 MilkDrop Lab 中创建|MilkDrop Lab में बनाया गया|Creado en MilkDrop Lab|أُنشئ في MilkDrop Lab
Rascunho local do MilkDrop Lab|Local MilkDrop Lab draft|MilkDrop Lab 本地草稿|MilkDrop Lab का स्थानीय ड्राफ़्ट|Borrador local de MilkDrop Lab|مسوّدة محلية من MilkDrop Lab
Jan Mróz (jaszunio15) · CC BY 3.0 · Adaptação PutsPuts|Jan Mróz (jaszunio15) · CC BY 3.0 · Adapted by PutsPuts|Jan Mróz (jaszunio15) · CC BY 3.0 · PutsPuts 改编|Jan Mróz (jaszunio15) · CC BY 3.0 · रूपांतरण PutsPuts|Jan Mróz (jaszunio15) · CC BY 3.0 · Adaptación de PutsPuts|Jan Mróz (jaszunio15) · CC BY 3.0 · إعداد PutsPuts
Substrate · Jared Tarbell · Adaptação PutsPuts|Substrate · Jared Tarbell · Adapted by PutsPuts|Substrate · Jared Tarbell · PutsPuts 改编|Substrate · Jared Tarbell · रूपांतरण PutsPuts|Substrate · Jared Tarbell · Adaptación de PutsPuts|Substrate · Jared Tarbell · إعداد PutsPuts
Crédito pela ideia original|Original concept|原始创意|मूल अवधारणा|Idea original|الفكرة الأصلية
Crédito pela ideia original · Geckoo1337|Original concept · Geckoo1337|原始创意 · Geckoo1337|मूल अवधारणा · Geckoo1337|Idea original · Geckoo1337|الفكرة الأصلية · Geckoo1337
Inspiração e criação|Inspiration and creation|灵感与创作|प्रेरणा और रचना|Inspiración y creación|الإلهام والإبداع
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  // Foundry signs and local drafts.
  for (const row of `
MilkDrop Lab · neste navegador|MilkDrop Lab · in this browser|MilkDrop Lab · 此浏览器|MilkDrop Lab · इस ब्राउज़र में|MilkDrop Lab · en este navegador|MilkDrop Lab · في هذا المتصفح
NÍVEL FRACTAL {level}|FRACTAL LEVEL {level}|分形层级 {level}|फ्रैक्टल स्तर {level}|NIVEL FRACTAL {level}|مستوى الكسيريات {level}
USE OS ATALHOS!|USE HOTKEYS!|试试快捷键！|शॉर्टकट आज़माएँ!|¡USA LOS ATAJOS!|جرّب الاختصارات!
AUMENTE ATÉ 11!|TURN IT TO 11!|音量开到 11！|आवाज़ 11 तक बढ़ाएँ!|¡SÚBELO HASTA 11!|ارفع الصوت إلى 11!
CUIDADO COM O VÃO|MIND THE GAP|小心间隙|खाई से बचें|CUIDADO CON EL HUECO|انتبه للفجوة
OLHE PARA BAIXO|LOOK DOWN|往下看|नीचे देखें|MIRA ABAJO|انظر إلى الأسفل
MAIS UM TÚNEL|ONE MORE TUNNEL|又一条隧道|एक और सुरंग|OTRO TÚNEL|نفق آخر
SEM FREIOS NO ESPAÇO|NO BRAKES IN SPACE|太空里没有刹车|अंतरिक्ष में ब्रेक नहीं|SIN FRENOS EN ÓRBITA|لا مكابح في الفضاء
JÁ CHEGAMOS?|ARE WE THERE YET?|到了吗？|पहुँच गए क्या?|¿YA LLEGAMOS?|هل وصلنا؟
TENTE O MENOR|TRY THE SMALL ONE|试试小的|छोटा वाला आज़माएँ|PRUEBA EL PEQUEÑO|جرّب الأصغر
ESCUTE BEM|LISTEN CLOSER|仔细听|ध्यान से सुनें|ESCUCHA BIEN|أنصت جيدًا
PISO NÃO ENCONTRADO|FLOOR NOT FOUND|未找到地面|फ़र्श नहीं मिला|SUELO NO ENCONTRADO|لم نجد الأرضية
OU ENCOLHE OU VOLTA|GO SMALL OR GO HOME|变小才能通过|छोटे बनो या घर जाओ|ENCOGE O VUELVE|صغّر حجمك أو عُد
SIGA A BATIDA|KEEP THE BEAT|跟上节拍|ताल बनाए रखें|SIGUE EL RITMO|حافظ على الإيقاع
INFINITO À FRENTE|INFINITY AHEAD|前方无穷远|आगे अनंत है|INFINITO A LA VISTA|اللانهاية أمامك
OS GRAVES POUSARAM|THE BASS HAS LANDED|低音已着陆|बास उतर चुका है|ATERRIZÓ EL BAJO|هبط الجهير
CUIDADO COM A TURBINA|MIND THE TURBINE|小心涡轮|टरबाइन से बचें|OJO CON LA TURBINA|احذر التوربين
RÁDIO|RADIO|电台|रेडियो|RADIO|إذاعة
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  // Saturn and Odyssey instruments and captions.
  for (const row of `
SINAL RECEBIDO|SIGNAL RECEIVED|已收到信号|सिग्नल मिला|SEÑAL RECIBIDA|تم استلام الإشارة
ALÉM DO HORIZONTE|BEYOND THE HORIZON|视界之外|क्षितिज के पार|MÁS ALLÁ DEL HORIZONTE|وراء الأفق
QUEDA LIVRE|FREE FALL|自由落体|मुक्त पतन|CAÍDA LIBRE|سقوط حر
ÓRBITA SEGURA|SAFE ORBIT|安全轨道|सुरक्षित कक्षा|ÓRBITA SEGURA|مدار آمن
EM FUGA|ESCAPING|正在逃逸|पलायन|EN ESCAPE|إفلات
TRAÇÃO DE EMERGÊNCIA|EMERGENCY THRUST|紧急推进|आपातकालीन प्रणोदन|EMPUJE DE EMERGENCIA|دفع طارئ
PROXIMIDADE|PROXIMITY|接近警报|निकटता|PROXIMIDAD|اقتراب
NAVEGAÇÃO|NAVIGATION|导航|नेविगेशन|NAVEGACIÓN|الملاحة
TEMPO A BORDO|SHIP TIME|船上时间|यान का समय|TIEMPO A BORDO|زمن المركبة
RAIO ORBITAL|ORBITAL RADIUS|轨道半径|कक्षीय त्रिज्या|RADIO ORBITAL|نصف قطر المدار
TEMPO DISTANTE|DISTANT TIME|远方时间|दूरस्थ समय|TIEMPO DISTANTE|الزمن البعيد
HORIZONTE|HORIZON|视界|क्षितिज|HORIZONTE|الأفق
DILATAÇÃO|TIME DILATION|时间膨胀|समय फैलाव|DILATACIÓN|تمدّد الزمن
SOL|SUN|太阳|सूर्य|SOL|الشمس
MERCÚRIO|MERCURY|水星|बुध|MERCURIO|عطارد
VÊNUS|VENUS|金星|शुक्र|VENUS|الزهرة
TERRA|EARTH|地球|पृथ्वी|TIERRA|الأرض
LUA|MOON|月球|चंद्रमा|LUNA|القمر
MARTE|MARS|火星|मंगल|MARTE|المريخ
JÚPITER|JUPITER|木星|बृहस्पति|JÚPITER|المشتري
SATURNO|SATURN|土星|शनि|SATURNO|زحل
URANO|URANUS|天王星|अरुण|URANO|أورانوس
NETUNO|NEPTUNE|海王星|वरुण|NEPTUNO|نبتون
TITÃ|TITAN|土卫六|टाइटन|TITÁN|تيتان
ENCÉLADO|ENCELADUS|土卫二|एन्सेलाडस|ENCÉLADO|إنسيلادوس
MIMAS|MIMAS|土卫一|माइमस|MIMAS|ميماس
TÉTIS|TETHYS|土卫三|टेथिस|TETIS|تيثيس
DIONE|DIONE|土卫四|डायोनी|DIONE|ديون
REIA|RHEA|土卫五|रीया|REA|ريا
PÃ|PAN|土卫十八|पैन|PAN|بان
DÁFNIS|DAPHNIS|土卫三十五|डैफ़निस|DAFNE|دافنيس
PROMETEU|PROMETHEUS|土卫十六|प्रोमीथियस|PROMETEO|بروميثيوس
PANDORA|PANDORA|土卫十七|पैंडोरा|PANDORA|باندورا
HIPÉRION|HYPERION|土卫七|हाइपीरियन|HIPERIÓN|هايبريون
JANO|JANUS|土卫十|जेनस|JANO|يانوس
BLÉRIOT|BLÉRIOT|布莱里奥|ब्लेरियो|BLÉRIOT|بليريو
ALDEBARÃ|ALDEBARAN|毕宿五|रोहिणी|ALDEBARÁN|الدبران
ENCKE|ENCKE|恩克环缝|एन्के|ENCKE|إنكه
EQUINÓCIO|EQUINOX|昼夜平分|विषुव|EQUINOCCIO|الاعتدال
POLO NORTE|NORTH POLE|北极|उत्तरी ध्रुव|POLO NORTE|القطب الشمالي
GRANDE TEMPESTADE|GREAT STORM|大风暴|विशाल तूफ़ान|GRAN TORMENTA|العاصفة الكبرى
AURORA BOREAL|NORTHERN LIGHTS|北极光|उत्तर ध्रुवीय ज्योति|AURORA BOREAL|الشفق الشمالي
TEMPESTADE|STORM|风暴|तूफ़ान|TORMENTA|عاصفة
UMBRA|UMBRA|本影|प्रच्छाया|UMBRA|الظل التام
ECLIPSE|ECLIPSE|食|ग्रहण|ECLIPSE|كسوف
ANEL A|A RING|A 环|A वलय|ANILLO A|الحلقة A
ANEL B|B RING|B 环|B वलय|ANILLO B|الحلقة B
ANEL C|C RING|C 环|C वलय|ANILLO C|الحلقة C
ANEL E|E RING|E 环|E वलय|ANILLO E|الحلقة E
DESPEDIDA|FAREWELL|告别|विदाई|DESPEDIDA|وداع
TRÂNSITO|TRANSIT|凌日|पारगमन|TRÁNSITO|عبور
TRANSMISSÃO|TRANSMISSION|透射|प्रसारण|TRANSMISIÓN|نفاذ الضوء
LAPSO DE TEMPO|TIME LAPSE|延时摄影|टाइम-लैप्स|CÁMARA RÁPIDA|تصوير متسارع
INTERPRETAÇÃO|INTERPRETATION|模拟重现|कलात्मक चित्रण|INTERPRETACIÓN|تصوّر فني
TRANSFERÊNCIA|TRANSFER|转移|स्थानांतरण|TRANSFERENCIA|انتقال
PLANO DO ANEL|RING PLANE|环平面|वलय का तल|PLANO DEL ANILLO|مستوى الحلقة
ALTITUDE  ·  SATURNO|ALTITUDE  ·  SATURN|高度  ·  土星|ऊँचाई  ·  शनि|ALTITUD  ·  SATURNO|الارتفاع  ·  زحل
VEL. RELATIVA|REL. VELOCITY|相对速度|सापेक्ष वेग|VEL. RELATIVA|السرعة النسبية
VEL. CIRCULAR|CIRCULAR SPEED|圆周速度|वृत्तीय चाल|VEL. CIRCULAR|السرعة الدائرية
ÓRBITA|ORBIT|轨道|कक्षा|ÓRBITA|المدار
TEMPO VISUAL|VISUAL TIME|画面时间|दृश्य का समय|TIEMPO VISUAL|زمن المشهد
DESVIO|EVASION|避让|बचाव|EVASIÓN|مناورة تفادٍ
RISCO DE IMPACTO|IMPACT RISK|碰撞风险|टक्कर का ख़तरा|RIESGO DE IMPACTO|خطر اصطدام
ATENÇÃO|CAUTION|注意|सावधान|ATENCIÓN|تنبيه
O gelo da borda interna ultrapassa Dáfnis.|Ice on the inner edge overtakes Daphnis.|内缘的冰块超过了土卫三十五。|भीतरी किनारे की बर्फ़ डैफ़निस से आगे निकलती है।|El hielo del borde interior adelanta a Dafne.|يتجاوز جليد الحافة الداخلية دافنيس.
A sombra revela ondas de até 1,5 km de altura.|Shadows reveal waves up to 1.5 km high.|阴影显露出高达 1.5 公里的波浪。|छाया से 1.5 किमी तक ऊँची लहरें दिखती हैं।|La sombra revela olas de hasta 1,5 km de altura.|يكشف الظل عن أمواج يصل ارتفاعها إلى 1.5 كم.
Pandora orbita logo além do anel F.|Pandora orbits just outside the F ring.|土卫十七紧贴 F 环外侧运行。|पैंडोरा F वलय के ठीक बाहर परिक्रमा करता है।|Pandora orbita justo fuera del anillo F.|تدور باندورا بمحاذاة الحافة الخارجية للحلقة F.
A gravidade de Prometeu abre canais no anel F.|Prometheus’s gravity carves channels in the F ring.|土卫十六的引力在 F 环中划出沟槽。|प्रोमीथियस का गुरुत्व F वलय में रास्ते बनाता है।|La gravedad de Prometeo abre canales en el anillo F.|تشقّ جاذبية بروميثيوس قنوات في الحلقة F.
Muitas crateras de Hipérion têm o fundo escuro.|Many of Hyperion’s craters have dark floors.|土卫七上许多陨石坑的底部都很暗。|हाइपीरियन के कई गड्ढों का तल गहरा काला है।|Muchos cráteres de Hiperión tienen el fondo oscuro.|قاع كثير من فوهات هايبريون داكن.
O gelo escapa por fraturas no polo sul.|Ice escapes through cracks at the south pole.|冰粒从南极的裂缝中喷出。|दक्षिणी ध्रुव की दरारों से बर्फ़ निकलती है।|El hielo escapa por las grietas del polo sur.|يندفع الجليد من شقوق القطب الجنوبي.
A luz refletida por Saturno revela a face escura.|Light reflected by Saturn reveals the dark side.|土星反射的光照亮了背光面。|शनि से परावर्तित रोशनी अँधेरे हिस्से को उजागर करती है।|La luz reflejada por Saturno revela la cara oscura.|يكشف الضوء المنعكس عن زحل الجانب المظلم.
Estas faixas guardam décadas de órbitas.|These bands record decades of orbital motion.|这些条带记录了数十年的轨道运动。|इन पट्टियों में दशकों की कक्षीय गति दर्ज है।|Estas franjas guardan décadas de movimiento orbital.|تسجّل هذه الأشرطة عقودًا من الحركة المدارية.
O interior de Saturno faz o anel ondular.|Oscillations inside Saturn send waves through the ring.|土星内部的振动在环中激起波纹。|शनि के भीतर के कंपन वलय में लहरें उठाते हैं।|Las oscilaciones dentro de Saturno crean ondas en el anillo.|تُحدث الاهتزازات داخل زحل تموّجات في الحلقة.
A hélice revela uma lua escondida no anel.|A propeller-shaped wake reveals a moon hidden in the ring.|螺旋桨状的尾迹暴露了藏在环中的小卫星。|पंखे जैसा निशान वलय में छिपे चंद्रमा का पता देता है।|La estela en forma de hélice delata una luna oculta en el anillo.|يكشف أثر يشبه المروحة عن قمر مختبئ في الحلقة.
A luz da estrela revela a concentração de gelo.|Starlight reveals how densely the ice is packed.|星光显现出冰粒的疏密。|तारे की रोशनी से बर्फ़ का घनत्व पता चलता है।|La luz de la estrella revela la concentración de hielo.|يكشف ضوء النجم عن كثافة الجليد.
O jato mantém seis lados enquanto as nuvens circulam.|The jet stream keeps its six sides as clouds swirl around it.|云层旋转，急流仍保持六边形。|बादलों के घूमने पर भी वायु धारा का षट्कोण बना रहता है।|La corriente conserva sus seis lados mientras giran las nubes.|يحافظ التيار النفّاث على أضلاعه الستة بينما تدور السحب.
A Terra é um ponto de luz além dos anéis.|Earth is a point of light beyond the rings.|光环之外的那个亮点就是地球。|वलयों के पार रोशनी का एक बिंदु है पृथ्वी।|La Tierra es un punto de luz más allá de los anillos.|الأرض نقطة ضوء خلف الحلقات.
Saturno vai ocultar Encélado.|Enceladus is about to pass behind Saturn.|土卫二即将被土星遮住。|एन्सेलाडस अब शनि के पीछे छिपने वाला है।|Saturno está a punto de ocultar a Encélado.|يوشك زحل أن يحجب إنسيلادوس.
Anéis estreitos projetam sombras largas.|Narrow rings cast wide shadows.|狭窄的光环投下宽阔的阴影。|पतले वलय चौड़ी परछाइयाँ डालते हैं।|Los anillos estrechos proyectan sombras anchas.|تلقي الحلقات الضيقة ظلالًا عريضة.
Uma perturbação em 1983 pode ter deixado estas ondas.|A disturbance in 1983 may have left these ripples.|这些波纹可能是 1983 年的一次扰动留下的。|ये लहरें शायद 1983 की एक हलचल से बनी थीं।|Una perturbación en 1983 pudo dejar estas ondas.|ربما خلّف اضطراب عام 1983 هذه التموّجات.
Três anéis finos ocupam esta divisão.|Three thin rings run through this gap.|这条环缝中有三道细环。|इस खाली जगह में तीन पतले वलय हैं।|Tres anillos finos atraviesan esta división.|تمر ثلاث حلقات رفيعة عبر هذه الفجوة.
O contraste das marcas radiais depende da luz.|The contrast of the radial streaks depends on the lighting.|放射状条纹的对比度取决于光照。|त्रिज्यीय धारियों का कंट्रास्ट रोशनी पर निर्भर करता है।|El contraste de las marcas radiales depende de la luz.|يتغيّر تباين الخطوط الشعاعية بحسب الإضاءة.
Por baixo, as faixas mais opacas ficam escuras.|Seen from below, the more opaque bands look dark.|从下方看，越不透明的条带越暗。|नीचे से देखने पर अधिक अपारदर्शी पट्टियाँ गहरी दिखती हैं।|Desde abajo, las franjas más opacas se ven oscuras.|تبدو الأشرطة الأكثر عتامة داكنة من الأسفل.
`.trim().split('\n')) {
    const [source, ...translations] = row.split('|');
    messages.set(source, translations);
  }

  for (const template of ['Gravar visual com áudio em {format}', 'Parar e baixar {format}', 'Baixar {format}']) {
    for (const format of ['MP4', 'WebM', 'MKV', 'Ogg']) {
      messages.set(template.replace('{format}', format),
        messages.get(template).map(text => text.replace('{format}', format)));
    }
  }

  const motionStudyDescription = '{name} · luz e movimento que reagem à música.';
  for (const name of [
    'Farol de Plasma', 'Bilhar Orbital', 'Recife Estelar', 'Areia Suspensa', 'Maré de Latão',
    'Véu de Ametista', 'Escrita de Vento', 'Monção de Glifos', 'Rente ao Mar', 'Ninho de Néon',
    'Seda ao Luar', 'Pontes de Fótons', 'Vitral Submerso', 'Pétalas de Nanquim', 'Pista de Saturno',
    'Eco Pirata', 'Asas de Cobalto', 'Cristais Errantes', 'Nó de Gravidade',
    'Chuva de Âmbar', 'Rastros de Mercúrio', 'Catedral Infinita'
  ]) {
    const names = messages.get(name);
    messages.set(motionStudyDescription.replace('{name}', name),
      messages.get(motionStudyDescription).map((description, i) => description.replace('{name}', names[i])));
  }

  const textState = new WeakMap();
  const attributeState = new WeakMap();
  const observedAttributes = ['aria-label', 'aria-description', 'aria-valuetext', 'alt', 'placeholder', 'title', 'label', 'content'];
  const trackedAttributes = new Set(observedAttributes);
  const blockedText = 'script,style,textarea,svg,.ace_editor,[contenteditable],#stage';
  const blockedAttributes = 'script,style,svg,.ace_editor,[contenteditable],#error,[data-i18n-ignore]';

  function authoredText(node) {
    const previous = textState.get(node);
    return node.data === previous?.rendered ? previous.source : node.data;
  }

  const sourceByStatus = new Map();
  for (const [source, translations] of messages) {
    for (const value of translations) sourceByStatus.set(value, source);
  }

  function updateText(node) {
    const element = node.parentElement;
    if (!element || element.closest(blockedText) || element.closest('[data-i18n-ignore],[data-i18n-skip]')) return;
    const authored = authoredText(node);
    const source = (element.id === 'status' || element.id === 'stage-alert') && !messages.has(authored)
      ? sourceByStatus.get(authored) ?? authored : authored;
    const significant = source.trim();
    if (!significant || /^[\d\s.:%×]+$/.test(significant)) return;
    const exampleOption = element.matches('option') ? element.closest('select')?.id : '';
    if (exampleOption === 'preset' && /^(local|lab-local|lab-published):/.test(element.value)) return;

    const translated = translate(significant, element);
    const rendered = translated === significant ? source : source.replace(significant, () => translated);
    textState.set(node, { source, rendered });
    if (node.data !== rendered) node.data = rendered;
  }

  function updateAttribute(element, name) {
    const value = element.getAttribute(name);
    if (!value || element.closest(blockedAttributes)) return;
    if (name === 'content' && !element.matches('meta[name="description"],meta[property="og:description"],meta[name="twitter:description"]')) return;
    if (name === 'label' && !element.matches('optgroup')) return;
    if (name === 'title' && element.matches('.preview-pick') && element.closest('.preset-card')?.querySelector('.preset-card-tag')?.textContent === t('Seus presets')) return;

    let attributes = attributeState.get(element);
    if (!attributes) attributeState.set(element, attributes = new Map());
    const previous = attributes.get(name);
    const source = value === previous?.rendered ? previous.source : value;
    const rendered = translate(source, element, name);
    attributes.set(name, { source, rendered });
    if (value !== rendered) element.setAttribute(name, rendered);
  }

  const attributeSelector = observedAttributes.map(name => '[' + name + ']').join(',');

  function apply(root = document.documentElement) {
    if (root.nodeType === Node.TEXT_NODE) {
      updateText(root);
      return;
    }
    if (root.nodeType !== Node.ELEMENT_NODE) return;
    if (root.matches('svg,script,style,.ace_editor,[data-i18n-ignore]')) return;
    for (const name of observedAttributes) updateAttribute(root, name);
    for (const child of root.querySelectorAll(attributeSelector)) {
      for (const name of observedAttributes) updateAttribute(child, name);
    }
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    for (let text = walker.nextNode(); text; text = walker.nextNode()) updateText(text);
  }

  function refreshLanguage() {
    activeLanguage=detectLanguage();
    document.documentElement.lang=activeLanguage;
    document.documentElement.dir=activeLanguage==='ar'?'rtl':'ltr';
    apply();
    document.dispatchEvent(new CustomEvent('puts-language-change', {detail:{language:activeLanguage}}));
  }

  window.PutsI18n={t,apply,introHeadline,introQuestion,get language(){return activeLanguage;}};
  refreshLanguage();
  const observer = new MutationObserver(records => {
    const changedNodes = new Set();
    const changedAttributes = new Map();
    for (const record of records) {
      if (record.type === 'attributes') {
        if (!trackedAttributes.has(record.attributeName)) continue;
        if (!changedAttributes.has(record.target)) changedAttributes.set(record.target, new Set());
        changedAttributes.get(record.target).add(record.attributeName);
      } else if (record.type === 'characterData') {
        changedNodes.add(record.target);
      } else {
        for (const added of record.addedNodes) changedNodes.add(added);
      }
    }
    for (const node of changedNodes) if (node.isConnected) apply(node);
    for (const [element, names] of changedAttributes) {
      if (element.isConnected) for (const name of names) updateAttribute(element, name);
    }
  });
  observer.observe(document.documentElement, {
    subtree: true,
    childList: true,
    characterData: true,
    attributes: true,
    attributeFilter: observedAttributes
  });
  window.addEventListener('languagechange', refreshLanguage);
  // The player, the capture window and the Lab share one language preference.
  window.addEventListener('storage', event => {
    if (event.key !== languageKey && event.key !== null) return;
    if (event.storageArea && event.storageArea !== window.localStorage) return;
    preferredLanguage = resolveLanguage(event.newValue);
    if (languageSelect) languageSelect.value = preferredLanguage || '';
    if (activeLanguage !== detectLanguage()) refreshLanguage();
  });
})();
