// Capturas do README em docs/img. Uso, com a aplicação no ar: npm run capturas
import { expect, test, type Page } from '@playwright/test'

const IMG = '../docs/img'

const lousa = (page: Page) => page.locator('section[aria-label="Lousa"]')

async function abrir(page: Page) {
  await page.goto('/')
  // Os cartões de desafio só aparecem depois que a API respondeu.
  await expect(lousa(page).getByRole('button', { name: /Tarde de estudos/ })).toBeVisible()
}

const peca = (page: Page, nome: string) => page.locator('button[aria-pressed]').filter({ hasText: nome })

async function carregarDesafio(page: Page, nome: string) {
  await lousa(page).getByRole('button', { name: new RegExp(nome) }).click()
}

test('tela inicial com os desafios prontos', async ({ page }) => {
  await abrir(page)
  await page.waitForTimeout(600)
  await page.screenshot({ path: `${IMG}/inicio.png` })
})

test('edição de uma atividade', async ({ page }) => {
  await abrir(page)
  await carregarDesafio(page, 'Tarde de estudos')
  await page.getByRole('button', { name: 'Opções de Praticar listening' }).click()
  await page.getByRole('menuitem', { name: 'Editar' }).click()
  await expect(page.getByRole('heading', { name: 'Editar atividade' })).toBeVisible()
  await page.waitForTimeout(700)
  await page.screenshot({ path: `${IMG}/cadastro.png` })
})

test('tentativa na régua com uma atividade recusada', async ({ page }) => {
  await abrir(page)
  await carregarDesafio(page, 'Tarde de estudos')
  for (const nome of ['Resolver 5 integrais', 'Ler capítulo sobre séries', 'Assistir videoaula', 'Revisar vocabulário']) {
    await peca(page, nome).click()
  }
  await peca(page, 'Lista de exercícios de Mochila').click()
  await expect(lousa(page).getByText('Faltam 15 min.')).toBeVisible()
  await page.waitForTimeout(900)
  await page.evaluate('window.scrollTo(0, 0)')
  await page.screenshot({ path: `${IMG}/tentativa.png` })
})

test('revelação, comparação com o atalho e tabela da PD', async ({ page }) => {
  await abrir(page)
  await carregarDesafio(page, 'Quando o atalho falha')
  // A mesma tentativa do atalho (guloso): 8 pontos contra 10 do melhor plano.
  await peca(page, 'Revisar mapa mental de Grafos').click()
  await peca(page, 'Revisar 10 flashcards').click()
  await page.getByRole('button', { name: /melhor plano/ }).first().click()
  await expect(page.getByTestId('tempo-plano-otimo')).toHaveText(/10 de 10 min/)
  await page.waitForTimeout(2800) // fim das animações da revelação
  await page.evaluate('window.scrollTo(0, 0)')
  await page.screenshot({ path: `${IMG}/revelacao.png` })

  const abas = page.locator('section[aria-label="Entenda a jogada"]')
  await page.getByRole('tab', { name: 'Comparar com o atalho' }).click()
  await expect(abas.getByText('Ficou 2 pontos atrás.')).toBeVisible()
  await page.waitForTimeout(500)
  await abas.screenshot({ path: `${IMG}/comparacao.png` })

  await page.getByRole('tab', { name: 'Como o EstudaPlan decidiu' }).click()
  await page.getByRole('button', { name: 'Próximo' }).click()
  await expect(abas.getByText('Passo 2 de 4')).toBeVisible()
  await page.waitForTimeout(500)
  await abas.screenshot({ path: `${IMG}/tabela.png` })
})

test('estado de erro com o backend fora do ar', async ({ page }) => {
  // Simula o backend parado: toda chamada à API falha na rede.
  await page.route('**/api/**', (rota) => rota.abort('connectionrefused'))
  await page.goto('/')
  await expect(page.getByText('Sem conexão com o servidor')).toBeVisible()

  await page.getByLabel('Tempo disponível em minutos').fill('60')
  await page.getByRole('button', { name: /Nova atividade/ }).click()
  await page.getByPlaceholder('Resolver a lista 3 de Grafos').fill('Revisar a lista de Programação Dinâmica')
  await page.getByPlaceholder('Projeto de Algoritmos').fill('Projeto de Algoritmos')
  await page.getByRole('button', { name: '30', exact: true }).click()
  await page.getByRole('radio', { name: 'Prioridade 8' }).click()
  await page.getByRole('button', { name: 'Adicionar', exact: true }).click()

  await page.getByRole('button', { name: /melhor plano/ }).first().click()
  await expect(lousa(page).getByText(/Não foi possível conectar ao servidor/)).toBeVisible()
  await page.waitForTimeout(400)
  await page.screenshot({ path: `${IMG}/estado-erro.png` })
})
