Prefabs can greatly increase the speed of any game/app project, I recently implemented Prefabs (yeah just like Unity) in our GameEngine, SURGE. What is a Prefab? Its actually explands to Prefabricated Objects, I wont discuss what prefabs are here, I want to elborate more on the C++ implementation side.

## Before Prefabs, what is a Scene/World?

A scene/world (For example the .unity files in Unity engine, the world file which holds all the game objects.) is just a JSON file in Surge(Converted to binary in the Runtime builds, for simplicity I will demonstrate the JSON example.)

A JSON file of startup scene looks like this:

```json
{
    "Scene": {
        "Entity0": {
            "Surge::IDComponent": {
                "ID": 3266240485715841348
            },
            "Surge::LightComponent": {
                "Active": true,
                "CastShadows": false,
                ...
            },
            "Surge::NameComponent": {
                "Name": "Directional Light"
            },
            "Surge::RelationshipComponent": {
                "ChildrenCount": 0,
                "FirstChild": 0,
                "NextSibling": 0,
                "Parent": 0,
                "PreviousSibling": 0
            },
            "Surge::TransformComponent": {
                "Position": { "X": 0.0, "Y": 0.0, "Z": 0.0 },
                "Rotation": { "X": 30.0, "Y": -30.0, "Z": 30.0 },
                "Scale": { "X": 1.0, "Y": 1.0, "Z": 1.0 }
            }
        },
        "Entity1": {
            ...
        },
        "Entity2": {
            ...
        },
        "Entity3": {
           ...
        },
        "Size": 4
    }
}
```
 This is a collection of all the entities and their components in the scene. So how that relates to a Prefab?

 ## Prefabs as Scene files

 Every prefab you create in Surge is a Scene with ONLY ONE ENTITY. Upon instantiation(via the lua script or pre-instantiated in hierarchy panel). The prebabs contains a few extra components such that the engine can identify them in the Editor and Runtime. When a Prefab is instantiated, the engine just spwans them into the running scene by copying their whole tree. Pre instantiated(already in hierarchy) prefabs are baked into the scene json file along with the Prefab related components, so that does not need any instantiation in runtime.

 ## Prefab Components

 ```cpp
/*One part of a prefab instance that differs from its prefab on purpose
Source: the prefab entity it belongs to (its UUID in the prefab asset)
Path: "Surge::TransformComponent.Scale" a field, "+Surge::MeshComponent" etc. */
struct PrefabOverride
{
    UUID Source = UUID::INVALID;
    String Path;
};

/* Root of a prefab instance, placed in the Editor or spawned by Scene::Instantiate. Instances hold a full copy of the prefab's data, nothing reads the prefab when a scene loads. Prefab is runtime data (Lua entity:GetPrefab()); ContentHash and Overrides are Editor only: cooked
scenes keep them in their editor section, which the Player never reads */
struct PrefabInstanceComponent
{
    AssetID Prefab = AssetID(AssetID::INVALID);
    uint64_t ContentHash = 0;// Editor: the prefab content this instance was last synced with
    Vector<PrefabOverride> Overrides; // Editor: sparse

    SURGE_REFLECTION_ENABLE;
};

/* Every entity of a prefab instance, its root included: the instance it belongs to and the prefab entity it was made from. Entities added on the instance have none. The link only counts while Instance is the UUID of the nearest PrefabInstanceComponent above (or on) the entity:
an entity moved out of its instance is no longer part of it. Copies keep the link only when their instance root is copied too. This is Editor only: cooked scenes keep it in their editor section, the Player/Runtime never creates it*/
struct PrefabLinkComponent
{
    UUID Instance = UUID::INVALID; // UUID of its instance root
    UUID Source = UUID::INVALID;   // UUID of the prefab entity in the prefab
    SURGE_REFLECTION_ENABLE;
};
 ```

Main thing here is the `PrefabInstanceComponent`, the root (the single entity in the prefab scene file) gets this component, and all the entities in the prefab gets `PrefabLinkComponent`, it tells the engine that this entity is part of the Prefab, the extra child you add as a child of the instantiated Prefab in hierarchy does not get the `PrefabLinkComponent`.

Well thats about it, a Prefab is just a scene file with one root entity and children in it, which are all part of that prefab. We instantiate prefab like this:

```cpp
Entity Scene::Instantiate(const Prefab& prefab, Entity parent, const glm::vec3* position, const glm::vec3* rotation)
{
    SURGE_PROFILE_FUNC("Scene::Instantiate");

    Entity templateRoot = prefab.GetRoot();
    if(!templateRoot)
    {
        Log<Severity::Error>("[Scene] Instantiate: the prefab {} has no root entity", prefab.GetID().Get());
        return {};
    }

    const bool wasDeferring = std::exchange(mDeferBodies, true);
    Entity root = CopyTree(templateRoot, parent, &prefab);
    TransformComponent& transform = root.GetComponent<TransformComponent>();
    if(position)
        transform.Position = *position;
    if(rotation)
        transform.Rotation = *rotation;
    transform.MarkDirty();

    mDeferBodies = wasDeferring;
    if(!mDeferBodies)
        FlushDeferredBodies();

    if(mIsRunning)
        StartScripts(root);
    return root;
}
```

Here `CopyTree` copies the whole template scene of the prefab asset into the current runtime scene. Thats about it. `FlushDeferredBodies` creates the Physics objects and `StartScripts` Starts Script x

----

For clearance this is what a prefab JSON looks like:

```json
{
    "PrefabRoot": 12592162698981687635,
    "Scene": {
        "Entity0": {
            "Surge::IDComponent": {
                "ID": 12592162698981687635
            },
            "Surge::MeshComponent": {
                "Active": true,
                "DropShadow": true,
                "MeshID": 687545747168659036
            },
            "Surge::NameComponent": {
                "Name": "Floor"
            },
            "Surge::RelationshipComponent": {
                "ChildrenCount": 0,
                "FirstChild": 0,
                "NextSibling": 0,
                "Parent": 0,
                "PreviousSibling": 0
            },
            "Surge::TransformComponent": {
                "Position": { "X": 0.0, "Y": 0.0, "Z": 0.0 },
                "Rotation": { "X": 0.0, "Y": 0.0, "Z": 0.0 },
                "Scale": { "X": 15.0, "Y": 1.0, "Z": 15.0 }
            }
        },
        "Size": 1
    },
    "Version": 1
}
```
Prefab root is basically the ID of the root entity `12592162698981687635`/`Floor`. So ye, prefabs are just scene files. I didnt add support for nested prefabs yet, but I dont think is needed for now as it makes the system a lot complicated.