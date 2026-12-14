import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { describe, expect, it } from 'vitest'
import type { OperationsGateway } from '../operations/application/ports'
import { FirstSteps } from './DashboardPage'

describe('FirstSteps', () => {
  it('guía al administrador y marca los productos como listos cuando ya hay', async () => {
    const operations = { products: async () => [{ product: { id: 'p1' } }] } as unknown as OperationsGateway
    render(<MemoryRouter><FirstSteps operations={operations} /></MemoryRouter>)
    const products = (await screen.findByText('Carga tus productos')).closest('li')!
    expect(await within(products).findByText('Listo')).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Programa el primer servicio' })).toHaveAttribute('href', '/ordenes/nueva')
  })
})
