#include "GroomCover.h"
#include "GroomComponent.h"
#include "GroomResources.h"
#include "GroomInstance.h"
#include "RenderingThread.h"

bool FGroomCover::Ready(UGroomComponent* Hair)
{
    if (!Hair || !Hair->GetSceneProxy() || Hair->IsPSOPrecaching()) return false;
    if (!Probe.IsValid()) Probe=MakeShared<TAtomic<int32>,ESPMode::ThreadSafe>(0);
    // At most one request in flight. Stop polling when every group has
    // rendered at the selected LOD. No game thread flush or GPU readback.
    const int32 State=Probe->Load();
    if (State!=0) return State>0;
    FHairStrandsInstances Groups;
    const int32 Count=int32(Hair->GetGroupCount());
    if (Count<1) return false;
    Groups.Reserve(Count);
    for (int32 I=0;I<Count;++I)
    {
        auto* Group=Hair->GetGroupInstance(I);
        if (!Group) return false;
        Groups.Emplace(static_cast<FHairStrandsInstance*>(Group));
    }
    Probe->Store(-1);
    // Retain the render instances just like the scene proxy. Neither
    // the owning actor nor the component is accessed off the game thread.
    ENQUEUE_RENDER_COMMAND(EquatorCheckStrands)(
        [Signal=Probe,Groups=MoveTemp(Groups)](FRHICommandListImmediate&)
        {
            bool bReady=true;
            for (const auto& Item:Groups)
            {
                const auto* Data=Item->GetHairData();
                const auto* Group=static_cast<const FHairGroupInstance*>(Item.GetReference());
                const auto* Rest=Group->Strands.RestResource;
                if (!Data || !Rest || !Rest->bIsInitialized || !Data->GetLODVisibility() ||
                    Item->GetHairGeometry()!=EHairGeometryType::Strands ||
                    Data->GetActiveStrandsCurveCount()==0 || Data->GetActiveStrandsPointCount()==0)
                {
                    bReady=false;
                    break;
                }
            }
            Signal->Store(bReady?1:0);
        });
    return false;
}
