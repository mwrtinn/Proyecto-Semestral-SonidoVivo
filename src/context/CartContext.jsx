
import {
  createContext,
  useState,
  useContext,
  useEffect
} from 'react';

import Swal from 'sweetalert2';
import { useAuth } from './AuthContext';
import { useProductos } from './ProductosContext';

const CartContext = createContext();

function calcularPrecio(producto) {
  const precio = Number(producto.precio);
  const descuento = Number(producto.descuento || 0);

  if (producto.enOferta && descuento > 0) {
    return Math.round(precio * (100 - descuento) / 100);
  }

  return precio;
}

export function CartProvider(props) {
  const [carritoGuardado, setCarrito] = useState([]);

  const { productos } = useProductos();
  const { usuario } = useAuth();

  const idUsuario = usuario?.id_usuario;
  const [propietario, setPropietario] = useState(idUsuario);

  useEffect(() => {
    if (
      propietario !== undefined &&
      propietario !== idUsuario
    ) {
      setCarrito([]);
    }

    setPropietario(idUsuario);
  }, [idUsuario, propietario]);

  // Utilizar siempre el precio original del catálogo
  // para evitar aplicar un descuento dos veces.
  const carrito = carritoGuardado.map(item => {
    const original = productos.find(p => p.id === item.id);

    if (!original) return item;

    return {
      ...item,
      ...original,
      precioOriginal: Number(original.precio),
      precio: calcularPrecio(original),
      cantidad: item.cantidad
    };
  });

  const agregarAlCarrito = (producto) => {
    const original = productos.find(
      p => p.id === producto.id
    );

    const stockMaximo = original
      ? Number(original.stock)
      : 0;

    const existente = carritoGuardado.find(
      item => item.id === producto.id
    );

    if (stockMaximo <= 0) {
      Swal.fire({
        icon: 'error',
        title: 'Producto agotado',
        text: 'Este producto no está disponible.',
        confirmButtonColor: '#dc3545'
      });

      return;
    }

    if (existente && existente.cantidad >= stockMaximo) {
      Swal.fire({
        icon: 'warning',
        title: 'Límite de stock',
        text: `Solo tenemos ${stockMaximo} unidades disponibles.`,
        confirmButtonColor: '#212529'
      });

      return;
    }

    setCarrito(actual => {
      const item = actual.find(
        p => p.id === producto.id
      );

      if (item) {
        if (item.cantidad >= stockMaximo) {
          return actual;
        }

        return actual.map(p =>
          p.id === producto.id
            ? { ...p, cantidad: p.cantidad + 1 }
            : p
        );
      }

      return [
        ...actual,
        {
          ...original,
          precioOriginal: Number(original.precio),
          precio: calcularPrecio(original),
          cantidad: 1
        }
      ];
    });

    Swal.fire({
      toast: true,
      position: 'bottom-end',
      icon: 'success',
      title: existente
        ? 'Cantidad actualizada en el carrito'
        : '¡Producto agregado al carrito!',
      showConfirmButton: false,
      timer: 1500
    });
  };

  const eliminarDelCarrito = (id) => {
    setCarrito(actual =>
      actual.filter(item => item.id !== id)
    );
  };

  const vaciarCarrito = () => {
    setCarrito([]);
  };

  const totalFisico = carrito.reduce(
    (total, item) => total + item.cantidad,
    0
  );

  const totalDinero = carrito.reduce(
    (total, item) => total + item.precio * item.cantidad,
    0
  );

  return (
    <CartContext.Provider
      value={{
        carrito,
        agregarAlCarrito,
        eliminarDelCarrito,
        vaciarCarrito,
        totalFisico,
        totalDinero
      }}
    >
      {props.children}
    </CartContext.Provider>
  );
}

export function useCarrito() {
  return useContext(CartContext);
}
