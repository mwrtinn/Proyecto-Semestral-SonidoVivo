
import { useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Container, Row, Col, Alert, Spinner } from 'react-bootstrap';
import PlantillaPublica from '../components/templates/PlantillaPublica';
import FormularioCheckout from '../components/organisms/FormularioCheckout';
import ResumenCompra from '../components/organisms/ResumenCompra';
import Boton from '../components/atoms/Boton';
import { useCarrito } from '../context/CartContext';
import { useProductos } from '../context/ProductosContext';
import { usePedidos } from '../context/PedidosContext';
import { useTituloPagina } from '../hooks/useTituloPagina';

function Checkout() {
  const navigate = useNavigate();

  const { carrito, totalDinero, vaciarCarrito } = useCarrito();
  const { cargarProductos } = useProductos();
  const { crearPedido } = usePedidos();

  const [cargando, setCargando] = useState(false);
  const [error, setError] = useState('');
  const [resultadoIncierto, setResultadoIncierto] = useState(false);

  const enviando = useRef(false);

  useTituloPagina('Confirmar pedido');

  const confirmarPedido = async (datos) => {
    if (
      enviando.current ||
      resultadoIncierto ||
      carrito.length === 0
    ) return;

    enviando.current = true;
    setCargando(true);
    setError('');

    let pedido;

    try {
      pedido = await crearPedido({
        nombre: datos.nombre,
        email: datos.email,
        telefono: datos.telefono,
        entrega: datos.entrega,
        direccion: datos.direccion || '',
        items: carrito.map((item) => ({
          id: item.id,
          id_producto: item.id,
          cantidad: item.cantidad
        }))
      });

    } catch (err) {
      if (
        !err.status ||
        err.status >= 500
      ) {
        setResultadoIncierto(true);
        setError(
          'No fue posible confirmar el resultado del pedido. ' +
          'Comprueba si fue registrado antes de intentar nuevamente.'
        );
      } else {
        setError(
          err.message || 'No se pudo registrar el pedido.'
        );
      }

      enviando.current = false;
      setCargando(false);
      return;
    }

    // El backend ya registró el pedido y descontó el stock.
    vaciarCarrito();

    // Actualizar el catálogo sin descontar stock nuevamente.
    try {
      if (cargarProductos) {
        await cargarProductos();
      }
    } catch (err) {
      console.warn('No se pudo actualizar el catálogo:', err.message);
    }

    navigate('/compra-exitosa', {
      replace: true,
      state: { pedido }
    });
  };

  if (carrito.length === 0) {
    return (
      <PlantillaPublica>
        <Container className="my-5 text-center">
          <h2 className="mb-3">Tu carrito está vacío</h2>

          <p className="text-muted mb-4">
            Agrega productos para poder confirmar tu pedido.
          </p>

          <Boton
            texto="Ir al catálogo"
            variante="dark"
            onClick={() => navigate('/catalogo')}
          />
        </Container>
      </PlantillaPublica>
    );
  }

  return (
    <PlantillaPublica>
      <Container className="my-5">
        <h2 className="mb-4">Confirmar pedido</h2>

        {error && (
          <Alert variant="danger">
            {error}
          </Alert>
        )}

        {cargando && (
          <Alert variant="info">
            <Spinner
              animation="border"
              size="sm"
              className="me-2"
            />
            Procesando tu pedido...
          </Alert>
        )}

        <Row className="g-4">
          <Col xs={12} lg={7}>
            <fieldset disabled={cargando || resultadoIncierto}>
              <FormularioCheckout
                onEnviar={confirmarPedido}
                cargando={cargando}
              />
            </fieldset>
          </Col>

          <Col xs={12} lg={5}>
            <ResumenCompra
              productos={carrito}
              total={totalDinero}
            />
          </Col>
        </Row>
      </Container>
    </PlantillaPublica>
  );
}

export default Checkout;
