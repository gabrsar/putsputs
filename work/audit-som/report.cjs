const fs=require('fs'),read=f=>fs.readFileSync(__dirname+'/'+f,'utf8').trim().split(/\r?\n/)
const files=require('./list.json').concat(fs.readdirSync('presets').filter(x=>x.startsWith('science-')))
const data={}, notes=read('notes')
for(let log of ['native','milk','extra','terrain','repeat'])for(let line of read(log+'.log')){
let i=line.indexOf(' {');if(i<0)continue
let {times}=JSON.parse(line.slice(i+1)),a=times.slice(times.length===64?8:4).sort((a,b)=>a-b)
data[line.slice(0,i)]=[a[Math.floor(a.length/2)]||'<1',a.at(-1)||'<1'].join(' / ')
}
let frag=['<1 / 1','1 / 1','1 / 1','2 / 2','2 / 3','<1 / 1','<1 / 1','1 / 1','1 / 1','<1 / 1','9 / 9']
let bands=['31,89 | 32,78 | 14,24 | 8,16','17,39 | 15,25 | 16,18 | 3,42','11,72 | 12,98 | 8,35 | 0,86','30,31 | 34,25 | 25,57 | 9,85','32,90 | 32,47 | 14,37 | 2,86','46,77 | 33,52 | 8,38 | 14,93','40,87 | 26,01 | 23,53 | 9,34','30,92 | 23,29 | 13,86 | 16,70','24,70 | 17,87 | 9,89 | 6,74','7,08 | 9,22 | 7,49 | 2,53','1,81 | 2,50 | 1,67 | 0,74','8,17 | 8,36 | 7,07 | 5,25']
const shaders=files.filter(x=>x.endsWith('.frag')).slice(0,12)
shaders.forEach((x,i)=>{if(i<11)data[x]=frag[i]})
let out=`# PutsPuts • Revisão de imagem, música e desempenho

## O que eu faria primeiro

1. **Deriva estelar** foi o único caso com mediana acima de 16,7 ms. Para chegar a 60 FPS, cortar pelo menos 6,3 ms e ainda abrir espaço para o player. Comparar a mesma câmera e seed com e sem detalhe distante. Rejeitar a mudança se as estrelas próximas perderem brilho ou a poeira começar a piscar.
2. **Neon District e Ruin Flight** levaram 15.481 e 6.811 ms para o primeiro quadro na primeira execução observada. Na repetição no mesmo perfil, 221 e 215 ms. Medir criação de contexto, compilação e primeira apresentação separadamente antes de escolher uma solução. Manter a cena anterior visível até a próxima ficar pronta.
3. **Halo fractal e Corredor de luz** têm pouca folga para transições. No Corredor, 13 ms de mediana e picos de 17 ms após aquecimento. Testar com o acabamento global ativo antes de sacrificar detalhe.
4. **Direção musical**. Distinguir três gestos na família das nebulosas. Halo desenha o contorno, Mandala distribui acentos e Afterglow guarda a cauda. Usar a energia e a tendência de a.rhythm para mudanças longas. Usar analysisDt para envelopes, sem multiplicar de novo a velocidade do relógio. Como ponto de partida, testar ataques de 15–30 ms e quedas de 120–220 ms em luzes percussivas. Para movimento de câmera, começar com 0,5–1,5 s de suavização. Só sincronizar divisões de tempo com confiança suficiente.

## Como ler as fichas

105 arquivos locais, incluindo auxiliares e variantes fora do menu. Referências visuais das prévias locais disponíveis e quadros de teste. As intervenções são propostas. As prévias podem estar desatualizadas. O ensaio não inclui audição com faixas reais, avaliação contínua de todos os vídeos ou o acervo externo do MilkDrop.

**4K em ms** mostra mediana superior / máximo observado após aquecimento. Chrome headless, ANGLE D3D11, RTX 4070 Ti SUPER, saída solicitada de 3840 × 2160, escala 1, parâmetros padrão do código de teste. Tempo de draw até leitura síncrona de um pixel, arredondado a ms. Inclui espera e trabalho de CPU, sem composição completa do player. Valores abaixo de 1 indicam arredondamento a zero. É uma triagem curta, sem garantia de FPS. A resolução interna pode variar.

Entrada sintética com grave 0,65, médio 0,35 e agudo 0,25, espectro constante e seno para MilkDrop. JS em 16 quadros, descartados 4, e GLSL em 7, descartados 4. Julia, Halo, Corredor, Deriva, Neon District e Ruin Flight repetidos em 64 quadros, descartados 8. As fichas usam a repetição nesses casos.

## Resposta ao som

Diferença absoluta média RGB em 255 contra silêncio no mesmo instante, aos 2 s, 320 × 180, 6 passos por segundo, seed 1337, modelo 0, via tests/shader-render.html. Pulso inclui ritmo de 120 BPM. As demais colunas usam uma banda isolada no máximo. Uma alteração localizada pode ser expressiva e produzir número pequeno. Esta medida também inclui deslocamento da geometria e não mede latência, qualidade ou volume percebido.

Arquivo | Pulso | Grave | Médio | Agudo
---|---:|---:|---:|---:
`+shaders.map((x,i)=>x+' | '+bands[i]).join('\n')+'\n'
for(let [title,indices] of [['Shaders e Zen',[...files.keys()].slice(73,102)],['Outros WebGL e ciência',[...files.keys()].filter(i=>i<8||i>=69&&i<73||i>=102)],['MilkDrop local',[...files.keys()].slice(8,69)]]){
out+='\n## '+title+'\n\nArquivo | 4K em ms | Identidade ou referência | Polimento a testar\n---|---:|---|---\n'
for(let i of indices){let f=files[i];if(!data[f]||!notes[i])throw Error(f)
out+='['+f.replace('milkdrop-','')+'](presets/'+f+') | '+data[f]+' | '+notes[i]+'\n'
if(parseInt(data[f])>9)console.log(f,data[f])}}
fs.writeFileSync('REVISAO-SHADERS.md',out)
