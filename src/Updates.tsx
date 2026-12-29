import { useRegisterSW } from "virtual:pwa-register/react";
export function Updates() {
  const {
    offlineReady: [ready, setReady],
    needRefresh: [refresh, setRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisteredSW(_, registration) {
      if (registration)
        window.addEventListener(
          "online",
          () => void registration.update().catch(() => {}),
        );
    },
  });
  if (!ready && !refresh) return null;
  return (
    <aside className="updates" data-refresh={refresh} role="status">
      {refresh
        ? "Versión disponible. Guarda tus cambios antes de recargar."
        : "Matr ya funciona sin conexión."}
      {refresh && (
        <button onClick={() => void updateServiceWorker(true)}>
          Actualizar
        </button>
      )}
      <button
        onClick={() => {
          setReady(false);
          setRefresh(false);
        }}
      >
        {refresh ? "Más tarde" : "Cerrar"}
      </button>
    </aside>
  );
}
