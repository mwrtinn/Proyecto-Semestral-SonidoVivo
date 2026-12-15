
import { useState, useRef } from 'react';

import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Row,
  Spinner,
  Table,
  Modal
} from 'react-bootstrap';

import PlantillaPublica from '../components/templates/PlantillaPublica';
import ResumenCompra from '../components/organisms/ResumenCompra';

import { usePedidos } from '../context/PedidosContext';
import { useProductos } from '../context/ProductosContext';
import { useTituloPagina } from '../hooks/useTituloPagina';
import { ESTADOS_PEDIDO } from '../dto/pedidos.dto';

const COLORES = {
  'En preparación': 'warning',
  'Enviado': 'primary',
  'Listo para retiro': 'info',
  'Entregado': 'success',
  'Cancelado': 'danger'
};

const moneda = new Intl.NumberFormat('es-CL', {
  style: 'currency',
  currency: 'CLP'
});

function estadosPermitidos(pedido) {
  if (pedido.estado === 'En preparación') {
    return [
      pedido.entrega === 'despacho'
        ? 'Enviado'
        : 'Listo para retiro',
      'Cancelado'
    ];
  }

  if (
    pedido.estado === 'Enviado' ||
    pedido.estado === 'Listo para retiro'
  ) {
    return ['Entregado'];
  }

  return [];
}

function AdminPedidos() {
  useTituloPagina('Administración de pedidos');

  const {
    pedidos,
    cargando,
    error,
    obtenerPedido,
    cambiarEstadoPedido,
    recargarPedidos
  } = usePedidos();

  const { cargarProductos } = useProductos();

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('');
  const [detalle, setDetalle] = useState(null);
  const [consultando, setConsultando] = useState(false);
  const [guardando, setGuardando] = useState(null);
  const [mensaje, setMensaje] = useState('');
  const [errorAccion, setErrorAccion] = useState('');

  const bloqueo = useRef(false);

  const pedidosFiltrados = pedidos.filter(pedido => {
    const texto = [
      pedido.id,
      pedido.id_usuario,
      pedido.nombre,
      pedido.email
    ].join(' ').toLowerCase();

    return texto.includes(busqueda.trim().toLowerCase()) &&
      (!filtro || pedido.estado === filtro);
  });

  async function verDetalle(id) {
    setConsultando(true);
    setErrorAccion('');

    try {
      const resultado = await obtenerPedido(id);
      setDetalle(resultado);
    } catch (err) {
      setErrorAccion(err.message);
    } finally {
      setConsultando(false);
    }
  }

  async function actualizarEstado(pedido, nuevoEstado) {
    if (
      bloqueo.current ||
      !estadosPermitidos(pedido).includes(nuevoEstado)
    ) return;

    if (!window.confirm(
      `¿Cambiar el pedido #${pedido.id} a "${nuevoEstado}"?`
    )) return;

    bloqueo.current = true;
    setGuardando(pedido.id);
    setMensaje('');
    setErrorAccion('');

    try {
      const actualizado = await cambiarEstadoPedido(
        pedido.id,
        nuevoEstado
      );

      setMensaje(
        `Pedido #${actualizado.id} actualizado a ${actualizado.estado}.`
      );

      // Al cancelar, el backend devuelve el stock.
      if (nuevoEstado === 'Cancelado') {
        await cargarProductos().catch(() => {});
      }

    } catch (err) {
      setErrorAccion(
        err.message || 'No se pudo actualizar el pedido.'
      );

      await recargarPedidos();

    } finally {
      bloqueo.current = false;
      setGuardando(null);
    }
  }

  const resumen = [
    {
      titulo: 'Total de pedidos',
      cantidad: pedidos.length
    },
    {
      titulo: 'En preparación',
      cantidad: pedidos.filter(
        p => p.estado === 'En preparación'
      ).length
    },
    {
      titulo: 'En tránsito o retiro',
      cantidad: pedidos.filter(
        p => ['Enviado', 'Listo para retiro'].includes(p.estado)
      ).length
    },
    {
      titulo: 'Entregados',
      cantidad: pedidos.filter(
        p => p.estado === 'Entregado'
      ).length
    }
  ];

  return (
    <PlantillaPublica>
      <Container className="my-5">

        <h2>Administración de pedidos</h2>

        <p className="text-muted">
          Consulta las compras y gestiona sus estados.
        </p>

        <Row className="g-3 mb-4">
          {resumen.map(item => (
            <Col xs={6} lg={3} key={item.titulo}>
              <Card className="h-100 shadow-sm">
                <Card.Body>
                  <div className="text-muted">
                    {item.titulo}
                  </div>
                  <h3 className="mb-0">
                    {item.cantidad}
                  </h3>
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>

        {mensaje && (
          <Alert
            variant="success"
            dismissible
            onClose={() => setMensaje('')}
          >
            {mensaje}
          </Alert>
        )}

        {(error || errorAccion) && (
          <Alert variant="danger">
            {errorAccion || error}
          </Alert>
        )}

        <Row className="g-3 mb-4">
          <Col xs={12} md={5}>
            <Form.Label>Buscar pedido o cliente</Form.Label>

            <Form.Control
              value={busqueda}
              placeholder="ID, nombre o correo"
              onChange={e => setBusqueda(e.target.value)}
            />
          </Col>

          <Col xs={12} md={4}>
            <Form.Label>Filtrar por estado</Form.Label>

            <Form.Select
              value={filtro}
              onChange={e => setFiltro(e.target.value)}
            >
              <option value="">Todos los estados</option>

              {ESTADOS_PEDIDO.map(estado => (
                <option key={estado} value={estado}>
                  {estado}
                </option>
              ))}
            </Form.Select>
          </Col>

          <Col xs={12} md={3} className="d-flex align-items-end">
            <Button
              variant="outline-dark"
              className="w-100"
              disabled={cargando || guardando !== null}
              onClick={() => {
                setErrorAccion('');
                recargarPedidos();
              }}
            >
              Actualizar pedidos
            </Button>
          </Col>
        </Row>

        {cargando && (
          <div className="text-center my-4">
            <Spinner animation="border" />
            <p>Cargando pedidos...</p>
          </div>
        )}

        {!cargando && !error && pedidosFiltrados.length === 0 && (
          <Alert variant="info">
            No se encontraron pedidos.
          </Alert>
        )}

        {pedidosFiltrados.length > 0 && (
          <Table responsive striped hover bordered>
            <thead className="table-dark">
              <tr>
                <th>Pedido</th>
                <th>Cliente</th>
                <th>Fecha</th>
                <th>Entrega</th>
                <th>Total</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>

            <tbody>
              {pedidosFiltrados.map(pedido => (
                <tr key={pedido.id}>
                  <td>#{pedido.id}</td>

                  <td>
                    <strong>{pedido.nombre}</strong>
                    <div className="small text-muted">
                      {pedido.email}
                    </div>
                  </td>

                  <td>
                    {new Date(pedido.fecha)
                      .toLocaleDateString('es-CL')}
                  </td>

                  <td>
                    {pedido.entrega === 'retiro'
                      ? 'Retiro'
                      : 'Despacho'}
                  </td>

                  <td>{moneda.format(pedido.total)}</td>

                  <td>
                    <Badge
                      bg={COLORES[pedido.estado] || 'secondary'}
                      text={pedido.estado === 'En preparación'
                        ? 'dark'
                        : undefined}
                    >
                      {pedido.estado}
                    </Badge>
                  </td>

                  <td>
                    <Button
                      size="sm"
                      variant="outline-dark"
                      className="mb-2"
                      disabled={
                        consultando ||
                        guardando !== null
                      }
                      onClick={() => verDetalle(pedido.id)}
                    >
                      Ver detalle
                    </Button>

                    {estadosPermitidos(pedido).length > 0 ? (
                      <Form.Select
                        size="sm"
                        aria-label={`Estado del pedido ${pedido.id}`}
                        value=""
                        disabled={
                          cargando ||
                          guardando !== null ||
                          consultando
                        }
                        onChange={e => actualizarEstado(
                          pedido,
                          e.target.value
                        )}
                      >
                        <option value="">
                          Cambiar estado
                        </option>

                        {estadosPermitidos(pedido).map(estado => (
                          <option key={estado} value={estado}>
                            {estado}
                          </option>
                        ))}
                      </Form.Select>
                    ) : (
                      <div className="small text-muted">
                        Estado final
                      </div>
                    )}

                    {guardando === pedido.id && (
                      <Spinner
                        animation="border"
                        size="sm"
                        className="mt-2"
                      />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </Table>
        )}

        <Modal
          show={detalle !== null}
          onHide={() => setDetalle(null)}
          size="lg"
          centered
          scrollable
        >
          <Modal.Header closeButton>
            <Modal.Title>
              Comprobante de pedido #{detalle?.id}
            </Modal.Title>
          </Modal.Header>

          <Modal.Body>
            {detalle && (
              <>
                <p>
                  <strong>Cliente: </strong>
                  {detalle.nombre}
                </p>

                <p>
                  <strong>Correo: </strong>
                  {detalle.email}
                </p>

                <p>
                  <strong>Teléfono: </strong>
                  {detalle.telefono}
                </p>

                <p>
                  <strong>Fecha: </strong>
                  {new Date(detalle.fecha)
                    .toLocaleString('es-CL')}
                </p>

                <p>
                  <strong>Estado: </strong>
                  {detalle.estado}
                </p>

                <p>
                  <strong>Entrega: </strong>
                  {detalle.entrega === 'retiro'
                    ? 'Retiro en tienda'
                    : 'Despacho a domicilio'}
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
          </Modal.Body>

          <Modal.Footer>
            <Button
              variant="dark"
              onClick={() => setDetalle(null)}
            >
              Cerrar
            </Button>
          </Modal.Footer>
        </Modal>

      </Container>
    </PlantillaPublica>
  );
}

export default AdminPedidos;
