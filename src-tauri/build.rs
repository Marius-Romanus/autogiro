fn main() {
    // Las órdenes propias de la app (xr.rs) pasan por la lista de permisos: la página del juego se
    // sirve desde localhost (origen «remoto» para Tauri) y solo llega a ellas con una capacidad.
    tauri_build::try_build(
        tauri_build::Attributes::new()
            .app_manifest(tauri_build::AppManifest::new().commands(&["xr_runtime"])),
    )
    .expect("tauri-build");
}
