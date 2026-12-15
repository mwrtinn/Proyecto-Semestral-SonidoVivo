
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';

import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Spinner,
  Stack
} from 'react-bootstrap';

import PlantillaPublica from '../components/templates/PlantillaPublica';
import ResumenCompra from '../components/organisms/ResumenCompra';
import { usePedidos } from '../context/PedidosContext';
import { useTituloPagina } from '../hooks/useTituloPagina';

const COLORES_ESTADO = {
  'En preparación': 'warning',
  'Enviado': 'primary',
  'Listo para retiro': 'info',
  'Entregado': 'success',
  'Cancelado': 'danger'
};

const formatoPrecio = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP'
});

function MisPedidos() {
  useTituloPagina('Mis pedidos');

  const {
    pedidos,
    cargando,
    error,
    obtenerPedido,
    recargarPedidos
  } = usePedidos();

  const [seleccionado, setSeleccionado] = useState(null);
  const [detalle, setDetalle] = useState(null);
  const [errorDetalle, setErrorDetalle] = useState('');

  useEffect(() => {
    if (seleccionado === null) return;

    let activo = true;

    obtenerPedido(seleccionado)
      .then(pedido => {
        if (activo) setDetalle(pedido);
      })
      .catch(err => {
        if (activo) {
          setErrorDetalle(
            err.message || 'No se pudo cargar el detalle.'
          );
        }
      });

    return () => {
      activo = false;
    };
  }, [seleccionado, obtenerPedido]);

  function verDetalle(id) {
    setDetalle(null);
    setErrorDetalle('');

    setSeleccionado(actual =>
      actual === id ? null : id
    );
  }

  function actualizar() {
    setSeleccionado(null);
    setDetalle(null);
    setErrorDetalle('');
    recargarPedidos();
  }

  return (
    <PlantillaPublica>
      <Container className="my-5">

        <Stack
          direction="horizontal"
          className="justify-content-between flex-wrap mb-4"
          gap={3}
        >
          <div>
            <h2>Mis pedidos</h2>
            <p className="text-muted mb-0">
              Consulta el historial y estado de tus compras.
            </p>
          </div>

          <Button
            variant="outline-dark"
            disabled={cargando}
            onClick={actualizar}
          >
            Actualizar pedidos
          </Button>
        </Stack>

        {cargando && (
          <div className="text-center my-4">
            <Spinner animation="border" />
            <p className="mt-2">Cargando pedidos...</p>
          </div>
        )}

        {error && (
          <Alert variant="danger">
            {error}
          </Alert>
        )}

        {!cargando && !error && pedidos.length === 0 && (
          <Alert variant="info">
            <Alert.Heading>
              Todavía no tienes pedidos
            </Alert.Heading>

            <p>
              Explora nuestro catálogo y realiza tu primera compra.
            </p>

            <Button as={Link} to="/catalogo" variant="dark">
              Ir al catálogo
            </Button>
          </Alert>
        )}

        {pedidos.map(pedido => (
          <Card key={pedido.id} className="mb-3 shadow-sm">

            <Card.Header className="bg-light">
              <Stack
                direction="horizontal"
                className="justify-content-between flex-wrap"
                gap={2}
              >
                <strong>Pedido #{pedido.id}</strong>

                <Badge
                  bg={COLORES_ESTADO[pedido.estado] || 'secondary'}
                  text={pedido.estado === 'En preparación'
                    ? 'dark'
                    : undefined}
                >
                  {pedido.estado}
                </Badge>
              </Stack>
            </Card.Header>

            <Card.Body>
              <p className="mb-2">
                <strong>Fecha: </strong>
                {new Date(pedido.fecha).toLocaleString('es-CL')}
              </p>

              <p className="mb-2">
                <strong>Entrega: </strong>
                {pedido.entrega === 'retiro'
                  ? 'Retiro en tienda'
                  : 'Despacho a domicilio'}
              </p>

              <p>
                <strong>Total: </strong>
                {formatoPrecio.format(pedido.total)}
              </p>

              <Button
                variant="dark"
                onClick={() => verDetalle(pedido.id)}
              >
                {seleccionado === pedido.id
                  ? 'Ocultar detalle'
                  : 'Ver detalle'}
              </Button>

              {seleccionado === pedido.id && (
                <div className="mt-4">

                  {errorDetalle && (
                    <Alert variant="danger">
                      {errorDetalle}
                    </Alert>
                  )}

                  {!detalle && !errorDetalle && (
                    <div className="text-center">
                      <Spinner animation="border" size="sm" />
                      <p>Cargando detalle...</p>
                    </div>
                  )}

                  {detalle && (
                    <>
                      <h5>Comprobante de compra #{detalle.id}</h5>

                      <p className="mb-1">
                        <strong>Cliente: </strong>
                        {detalle.nombre}
                      </p>

                      <p className="mb-1">
                        <strong>Correo: </strong>
                        {detalle.email}
                      </p>

                      <p className="mb-3">
                        <strong>Teléfono: </strong>
                        {detalle.telefono}
                      </p>

                      {detalle.entrega === 'despacho' && (
                        <p>
                          <strong>Dirección: </strong>
                          {detalle.direccion}
                        </p>
                      )}

                      <ResumenCompra
                        titulo="Productos del pedido"
                        productos={detalle.items || []}
                        total={detalle.total}
                      />
                    </>
                  )}

                </div>
              )}

            </Card.Body>
          </Card>
        ))}

      </Container>
    </PlantillaPublica>
  );
}

export default MisPedidos;
