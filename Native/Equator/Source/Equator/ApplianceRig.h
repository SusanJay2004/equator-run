#pragma once
#include "CoreMinimal.h"
#include "Components/PoseableMeshComponent.h"
#include "ApplianceRig.generated.h"

/** The bind pose fits a vehicle in a garage. The live pose may span a street
 * and several floors. Include the whole path from the pivot to the basket. */
UCLASS(Transient)
class UApplianceRig final : public UPoseableMeshComponent
{
    GENERATED_BODY()
public:
    static FBoxSphereBounds Sweep(const FBoxSphereBounds& Chassis,const FTransform& At,TConstArrayView<FTransform> Bones)
    {
        if (Bones.IsEmpty()) return Chassis;
        FBox Joints(ForceInit);
        for (const FTransform& Bone:Bones)
            Joints+=At.TransformPosition(Bone.GetTranslation());
        // Include the outside of the cage, the guard rails and the nozzle.
        return FBoxSphereBounds(Chassis.GetBox()+Joints.ExpandBy(178.));
    }
    virtual FBoxSphereBounds CalcBounds(const FTransform& LocalToWorld) const override
    {
        return Sweep(Super::CalcBounds(LocalToWorld),LocalToWorld,GetComponentSpaceTransforms());
    }
};
