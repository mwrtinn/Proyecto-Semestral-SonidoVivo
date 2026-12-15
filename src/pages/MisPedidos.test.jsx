
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import MisPedidos from './MisPedidos';
import { usePedidos } from '../context/PedidosContext';

vi.mock('../components/templates/PlantillaPublica', () => ({
  default: ({ children }) => <main>{children}</main>
}));

vi.mock('../context/PedidosContext', () => ({
  usePedidos: vi.fn()
}));

describe('Página: Mis pedidos', () => {
  const recargarPedidos = vi.fn();
  const obtenerPedido = vi.fn();

  const pedido = {
    id: 4,
    nombre: 'Cliente Prueba',
    email: 'prueba01@ejemplo.cl',
    telefono: '912345678',
    fecha: '2026-12-14T19:00:00Z',
    entrega: 'retiro',
    estado: 'En preparación',
    total: 189990
  };

  beforeEach(() => {
    vi.clearAllMocks();

    usePedidos.mockReturnValue({
      pedidos: [],
      cargando: false,
      error: '',
      obtenerPedido,
      recargarPedidos
    });
  });

  function renderPagina() {
    return render(
      <MemoryRouter>
        <MisPedidos />
      </MemoryRouter>
    );
  }

  it('Informa cuando el cliente no tiene pedidos', () => {
    renderPagina();

    expect(
      screen.getByText('Todavía no tienes pedidos')
    ).toBeInTheDocument();
  });

  it('Muestra los pedidos y su estado', () => {
    usePedidos.mockReturnValue({
      pedidos: [pedido],
      cargando: false,
      error: '',
      obtenerPedido,
      recargarPedidos
    });

    renderPagina();

    expect(
      screen.getByText('Pedido #4')
    ).toBeInTheDocument();

    expect(
      screen.getByText('En preparación')
    ).toBeInTheDocument();
  });

  it('Permite actualizar el historial', () => {
    renderPagina();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Actualizar pedidos'
      })
    );

    expect(recargarPedidos).toHaveBeenCalledTimes(1);
  });

  it('Permite consultar el detalle de un pedido', async () => {
    obtenerPedido.mockResolvedValue({
      ...pedido,
      items: [
        {
          id: 2,
          nombre: 'Guitarra Acústica Dreadnought',
          cantidad: 1,
          precio: 189990
        }
      ]
    });

    usePedidos.mockReturnValue({
      pedidos: [pedido],
      cargando: false,
      error: '',
      obtenerPedido,
      recargarPedidos
    });

    renderPagina();

    fireEvent.click(
      screen.getByRole('button', {
        name: 'Ver detalle'
      })
    );

    expect(obtenerPedido).toHaveBeenCalledWith(4);

    expect(
      await screen.findByText('Guitarra Acústica Dreadnought')
    ).toBeInTheDocument();
  });
});
