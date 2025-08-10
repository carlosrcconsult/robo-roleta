import { NextRequest, NextResponse } from 'next/server';
import puppeteer from 'puppeteer-core';
import Chromium from '@sparticuz/chromium';
import { db } from '../../../../lib/prisma';
import axios from 'axios';

function delay(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function GET(req: NextRequest) {
  if (req.method !== 'GET') {
    return NextResponse.json({ error: 'Método incorreto!' }, { status: 405 });
  }

  const maxTentativas = 5;
  const delayEntreTentativas = 30000; // 30 segundos
  let tentativa = 0;
  let sucesso = false;
  let resultadosColetados = 0;

  while (tentativa < maxTentativas && !sucesso) {
    tentativa++;
    console.log(`[TENTATIVA ${tentativa}] Executando automação...`);

    try {
      resultadosColetados = await executarAutomacao();

      if (resultadosColetados >= 50) {
        sucesso = true;
        break;
      } else {
        console.warn(`[WARN] Apenas ${resultadosColetados} resultados salvos.`);
      }
    } catch (err) {
      console.error(`[ERRO] Tentativa ${tentativa} falhou.`, err);
    }

    if (!sucesso) await delay(delayEntreTentativas);
  }

  if (sucesso) {
    return NextResponse.json({
      status: 'SUCCESS',
      tentativa,
      resultados: resultadosColetados,
      message: 'Automação finalizada com sucesso.',
    });
  }

  return NextResponse.json(
    {
      status: 'FAILED',
      tentativa,
      resultados: resultadosColetados,
      message: 'Automação falhou após várias tentativas.',
    },
    { status: 500 },
  );
}

async function executarAutomacao(): Promise<number> {
  const currentDate = new Date();
  const browser = await puppeteer.launch({
    headless: false,
    args: [...Chromium.args, '--disable-extensions', '--disable-dev-shm-usage'],
    executablePath: await Chromium.executablePath(),
  });

  try {
    const page = await browser.newPage();
    await page.goto('https://lotogreen.bet.br/play/6253');
    console.log('[INFO] Navegador iniciado e URL carregada.');
    await delay(5000);

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Aceitar cookies'),
      );
      btn?.click();
    });
    console.log('[INFO] Botão "Aceitar cookies" clicado.');
    await delay(10000);

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Sim'),
      );
      btn?.click();
    });
    console.log('[INFO] Botão "Sim" clicado.');
    await delay(5000);

    await page.evaluate(() => {
      const btn = Array.from(document.querySelectorAll('button')).find((b) =>
        b.textContent?.includes('Entrar'),
      );
      btn?.click();
    });
    console.log('[INFO] Botão "Entrar" clicado.');
    await delay(5000);

    const inputEmail = await page.$('input[placeholder*="Email ou CPF"]');
    await inputEmail?.click({ clickCount: 3 });
    await inputEmail?.type('carlos8189.mk@gmail.com');
    console.log('[INFO] Email digitado.');

    const inputSenha = await page.$('input[placeholder*="Senha"]');
    await inputSenha?.click({ clickCount: 3 });
    await inputSenha?.type('Cxr430r909.+');
    console.log('[INFO] Senha digitada.');
    await delay(500);

    await page.evaluate(() => {
      const pEntrar = Array.from(document.querySelectorAll('p')).find((b) =>
        b.textContent?.includes('Entrar'),
      );
      pEntrar?.click();
    });
    console.log('[INFO] Segundo clique em "Entrar".');
    await delay(5000);

    await page.evaluate(() => {
      const btns = Array.from(document.querySelectorAll('button')).filter((b) =>
        b.querySelector('svg[data-v-c3ad5561]'),
      );
      btns[12]?.click();
    });
    console.log('[INFO] MODAL FECHADO".');
    await delay(1500);

    await page.waitForSelector('iframe');
    const iframe1 = await page.$('iframe');
    const frame1 = await iframe1?.contentFrame();
    const iframe2 = await frame1?.$('iframe');
    const frame2 = await iframe2?.contentFrame();

    if (!frame2)
      throw new Error('Frame do jogo não foi carregado corretamente.');

    console.log('[INFO] Frame interno carregado com sucesso.');
    await delay(2000);

    const btnEstatisticas = await frame2.$("[data-role='statistics-button']");
    await btnEstatisticas?.click();
    console.log('[INFO] Botão de estatísticas clicado.');
    await delay(2000);

    const btnUltimas50 = await frame2.$("[data-label='ÚLTIMAS 500']");
    await btnUltimas50?.click();
    console.log('[INFO] Botão "Últimas 50" clicado.');
    await delay(2000);

    const allResults = await frame2.$$('.value--dd5c7');
    if (!allResults?.length) throw new Error('Nenhum resultado encontrado.');
    await delay(2000);

    const resultados = await Promise.all(
      allResults
        .slice(13)
        .map((item) => item.evaluate((el) => el.textContent?.trim() || '')),
    );

    console.log(`[INFO] ${resultados.length} resultados coletados.`);
    await delay(2000);

    // Salva o screenshot em disco (temporariamente)
const screenshotBuffer = await page.screenshot({ fullPage: true });
const base64Image = screenshotBuffer.toString();

// Upload para ImgBB
const imgbbApiKey = 'c774e7d3b227c074e55ab858379edd93'; // substitua pela sua chave
const response = await axios.post('https://api.imgbb.com/1/upload', null, {
  params: {
    key: imgbbApiKey,
    image: base64Image,
    name: `screenshot_${Date.now()}`,
  },
});

// Extrai a URL da imagem
const imageUrl = response.data.data.url as string;

for (const numero of resultados) {
  await db.results_bets.create({
    data: {
      result_number: Number(numero),
      date: currentDate,
      image_base64: imageUrl, // ⚠️ certifique-se de que sua tabela tenha esse campo
    },
  });
}

    console.log('[INFO] Resultados salvos no banco de dados.');
    await delay(2000);

    await browser.close();
    return resultados.length;
  } catch (error) {
    await browser.close();
    throw error;
  }
}
