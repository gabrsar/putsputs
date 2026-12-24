# Cassini ISS small satellite shapes

Thomas, P., Joseph, J. & Ansty, T. (2018), *Saturn Small Moon Shape Models V1.0*,
NASA Planetary Data System, urn:nasa:pds:saturn_satellite_shape_models::1.0.
[Instrument and coordinates for Pandora](https://sbnarchive.psi.edu/pds4/cassini/saturn_satellite_shape_models_V1_0/document/pandora_document.pdf).

The mesh coordinates (km) and triangle topology are from the Thomas 2018 OBJ conversions
provided by Greg Frieger's 3D Asteroid Catalogue. Use the following sources with
[scripts/saturn-shapes.py](../../scripts/saturn-shapes.py), saving each as its name before the _30k suffix plus .obj.

- [Daphnis](https://3d-asteroids.space/data/moons/models/S35_Daphnis_30k.obj)
- [Pandora](https://3d-asteroids.space/data/moons/models/S17_Pandora_30k.obj)
- [Prometheus](https://3d-asteroids.space/data/moons/models/S16_Prometheus_30k.obj)
- [Hyperion](https://3d-asteroids.space/data/moons/models/S7_Hyperion_30k.obj)

The little-endian ISS1 file keeps every face and quantizes each coordinate to a signed 16-bit integer.
Material, albedo, unresolved pits, lighting and camera positions in the visualizer are illustrative.
