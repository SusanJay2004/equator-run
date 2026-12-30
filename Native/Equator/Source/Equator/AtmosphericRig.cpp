#include "IsleDirector.h"
#include "Monsoon.h"
#include "FlightShadows.h"
#include "QuayMesh.h"
#include "Camera/CameraActor.h"
#include "Camera/CameraComponent.h"
#include "Equator.h"
#include "Canopy.h"
#include "Verge.h"
#include "Components/DirectionalLightComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyLightComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/VolumetricCloudComponent.h"
#include "Materials/MaterialInstanceDynamic.h"

void AIsleDirector::InitMonsoon()
{
    const TCHAR* Path=TEXT("/Game/Generated/Material/MI_Squall.MI_Squall");
    if (auto* Base=LoadObject<UMaterialInterface>(nullptr,Path))
    {
        CloudCover=UMaterialInstanceDynamic::Create(Base,this);
        Clouds->SetMaterial(CloudCover);
    }
    else UE_LOG(LogEquator,Error,TEXT("Missing volumetric cloud %s"),Path);
    BuildFirmament();
    Clouds->SetLayerBottomAltitude(1.19f);
    Clouds->SetLayerHeight(4.05f);
    Clouds->SetTracingMaxDistance(57.f);
    Clouds->SetTracingStartMaxDistance(255.f);
    Clouds->SetShadowTracingDistance(6.5f);
    Clouds->SetStopTracingTransmittanceThreshold(.008f);
    Clouds->SetGroundAlbedo(FColor(75,95,112));
    Clouds->SetReflectionViewSampleCountScale(.281f);
    Clouds->SetShadowReflectionViewSampleCountScale(.27f);
    Sky->SetMultiScatteringFactor(1.06f);
    Sky->SetTransmittanceMinLightElevationAngle(-5.75f);
    Sky->SetMieAnisotropy(.821f);
    Mist->SetFogHeightFalloff(.164f);
    Mist->SetFogMaxOpacity(.972f);
    Mist->SetVolumetricFogScatteringDistribution(.462f);
}

void AIsleDirector::SetDaylight(float Altitude,float Azimuth,float Cover,float Haze,float Flash)
{
    SkyElevation=Altitude; SkyAzimuth=Azimuth;
    SkyCloud=Cover; SkyHaze=Haze; SkyFlash=Flash;
    auto B=FEquatorSky::Calculate(Altitude,Azimuth,Cover,Haze,SkyState.B,Flash);
    if (bCelestial && StarChart)
    {
        B.Moonlight(Selene,LitFraction);
        const FVector ToSun=-B.Direct.Vector();
        StarChart->SetVectorParameterValue(TEXT("Sol"),FLinearColor(ToSun.X,ToSun.Y,ToSun.Z,1.f));
        StarChart->SetVectorParameterValue(TEXT("Air"),FLinearColor(B.Night,B.Haze,B.Cloud,1.f));
    }
    SkyState.R=B.Night;
    if(Lens)
    {
        // Lift the low end, with slightly less lift in blue to preserve skin
        // tones in moonlight. Keep lit shop windows at the chosen exposure.
        auto& FX=Lens->GetCameraComponent()->PostProcessSettings;
        FX.bOverride_ColorGammaShadows=1;
        FX.bOverride_ColorCorrectionShadowsMax=1;
        FX.ColorCorrectionShadowsMax=.156f;
        const float K=B.Night*(.103f+.026f*B.Storm);
        FX.ColorGammaShadows=FVector4(1.+K*1.021,1.+K*.958,1.+K*.81,1.);
    }
    for (auto& M : Palette)
        if (auto* Dyn = Cast<UMaterialInstanceDynamic>(M))
            Dyn->SetVectorParameterValue(TEXT("SkyState"), SkyState);
    if (Canopy) Canopy->Weather(SkyState);
    if (Verge) Verge->Weather(SkyState);
    if (Level!=WeatherQuality)
    {
        WeatherQuality=Level;
        Sun->ContactShadowLengthInWS=true;
        Sun->ContactShadowLength=EquatorShadows::ContactLength(Level);
        Sun->ContactShadowCastingIntensity=.61f;
        Sun->ContactShadowNonCastingIntensity=0.f;
        Sun->MarkRenderStateDirty();
        for (const auto Slot : {ESurface::Horizon,ESurface::Terrain})
            if (auto* Layer=Cast<UMaterialInstanceDynamic>(Palette[int32(Slot)]))
                Layer->SetScalarParameterValue(TEXT("ViewQuality"),float(Level));
        Clouds->SetVisibility(Level>0 && CloudCover!=nullptr);
        Clouds->SetViewSampleCountScale(Level>2?1.f:Level>1?.682f:.434f);
        Clouds->SetShadowViewSampleCountScale(Level>2?.937f:.536f);
        Clouds->SetbUsePerSampleAtmosphericLightTransmittance(Level>2);
        Mist->SetVolumetricFog(Level>0);
    }
    if (CloudCover)
    {
        CloudCover->SetScalarParameterValue(TEXT("Cloud_GlobalCoverage"),-.501f+.763f*B.Cloud);
        CloudCover->SetScalarParameterValue(TEXT("Cloud_GlobalDensity"),.0068f+.0083f*B.Storm);
        CloudCover->SetVectorParameterValue(TEXT("Cloud_AlbedoColor"),B.CloudTint);
        CloudCover->SetScalarParameterValue(TEXT("Layout_CloudGlobalScale"),148.f);
        const float Wind=1.386f+2.417f*B.Storm;
        CloudCover->SetVectorParameterValue(TEXT("Layout_WindControls"),FLinearColor(-Wind,.571f*Wind,.573f,.36f));
        Clouds->SetSkyLightCloudBottomOcclusion(.134f+.427f*B.Storm);
    }
    Sun->SetWorldRotation(B.Direct);
    Sun->SetIntensity(B.Solar);
    Sun->SetLightSourceAngle(.842f+1.77f*B.Cloud);
    Sun->SetLightColor(B.Daylight);
    Moon->SetWorldRotation(B.Satellite);
    Moon->SetIntensity(B.Lunar);
    Skylight->SetIntensity(3.08f+1.463f*B.Night+.71f*B.Storm);
    Skylight->SetLightColor(B.SkyLight);
    Sky->SetMieScatteringScale(.00218f+.0058f*B.Haze+.0024f*B.Storm);
    Sky->SetSkyAndAerialPerspectiveLuminanceFactor(B.Atmosphere);
    Sky->SetAerialPespectiveViewDistanceScale(.93f+1.43f*B.Haze);
    Mist->SetStartDistance(2180.f-1580.f*B.Haze);
    Mist->SetFogDensity(B.Density);
    Mist->SetFogInscatteringColor(B.Air);
    Mist->SetVolumetricFogExtinctionScale(.786f+.433f*B.Storm);
}
