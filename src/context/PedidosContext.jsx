
import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
  useRef
} from 'react';

import { useAuth } from './AuthContext';
import { leerToken } from '../services/api';
import * as service from '../services/pedidos';

const PedidosContext = createContext(null);

export function PedidosProvider(props) {
  const { usuario } = useAuth();
  const token = usuario ? leerToken() : null;
  const solicitudActual = useRef(0);

  const [estado, setEstado] = useState({
    token: null,
    pedidos: [],
    cargando: false,
    error: ''
  });

  const recargarPedidos = useCallback(async () => {
    const solicitud = ++solicitudActual.current;

    if (!token) {
      setEstado({
        token: null,
        pedidos: [],
        cargando: false,
        error: ''
      });
      return;
    }

    setEstado(actual => ({
      token,
      pedidos: actual.token === token ? actual.pedidos : [],
      cargando: true,
      error: ''
    }));

    try {
      const pedidos = await service.listarPedidos();

      if (
        solicitud === solicitudActual.current &&
        leerToken() === token
      ) {
        setEstado({
          token,
          pedidos,
          cargando: false,
          error: ''
        });
      }
    } catch (err) {
      if (
        solicitud === solicitudActual.current &&
        leerToken() === token
      ) {
        setEstado(actual => ({
          ...actual,
          cargando: false,
          error: err.message || 'No se pudieron cargar los pedidos.'
        }));
      }
    }
  }, [token]);

  useEffect(() => {
    recargarPedidos();

    return () => {
      solicitudActual.current += 1;
    };
  }, [recargarPedidos]);

  function guardar(pedido) {
    if (!token || leerToken() !== token) return;

    setEstado(actual => ({
      ...actual,
      token,
      pedidos: [
        pedido,
        ...(actual.token === token
          ? actual.pedidos.filter(p => p.id !== pedido.id)
          : [])
      ]
    }));
  }

  async function crearPedido(datos) {
    const pedido = await service.crearPedido(datos);

    guardar(pedido);

    if (leerToken() === token) {
      recargarPedidos();
    }

    return pedido;
  }

  async function cambiarEstadoPedido(id, valor) {
    const pedido = await service.cambiarEstadoPedido(id, valor);

    guardar(pedido);

    if (leerToken() === token) {
      recargarPedidos();
    }

    return pedido;
  }

  return (
    <PedidosContext.Provider
      value={{
        pedidos: estado.token === token ? estado.pedidos : [],
        cargando: !!token && (
          estado.token !== token || estado.cargando
        ),
        error: estado.token === token ? estado.error : '',
        crearPedido,
        obtenerPedido: service.obtenerPedido,
        cambiarEstadoPedido,
        recargarPedidos
      }}
    >
      {props.children}
    </PedidosContext.Provider>
  );
}

export function usePedidos() {
  const contexto = useContext(PedidosContext);

  if (!contexto) {
    throw new Error(
      'usePedidos debe usarse dentro de un PedidosProvider'
    );
  }

  return contexto;
}
