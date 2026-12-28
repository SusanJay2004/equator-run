#include "Monsoon.h"

FEquatorSky FEquatorSky::Calculate(float Elevation,float Azimuth,float Cover,float HazeAmount,float Rain,float Whiteout)
{
    FEquatorSky Sky;
    auto Mix=[](FLinearColor A,FLinearColor B,float Weight){return A+(B-A)*Weight;};
    Sky.Cloud=FMath::Clamp(Cover,0.f,1.f);
    Sky.Storm=FMath::SmoothStep(.63f,1.f,Sky.Cloud)*.715f+.285f*FMath::Clamp(Rain,0.f,1.f);
    Sky.Haze=FMath::Clamp(HazeAmount,0.f,1.f);
    Sky.Flash=FMath::Clamp(Whiteout,0.f,1.f);
    const float Elev=FMath::Clamp(Elevation,-90.f,90.f);
    const float Day=Sky.Day=FMath::SmoothStep(-7.1f,10.3f,Elev);
    const float High=FMath::SmoothStep(.8f,43.f,Elev);
    const float Blue=FMath::SmoothStep(-13.f,-3.f,Elev)*(1.f-FMath::SmoothStep(-2.f,4.f,Elev));
    const float Night=Sky.Night=1.f-FMath::SmoothStep(-5.4f,9.1f,Elev);
    const float Sunset=Sky.Sunset=FMath::SmoothStep(-5.f,1.92f,Elev)*(1.-FMath::SmoothStep(5.8f,19.f,Elev));
    // X north, Y east. The UE light vector points from sun to ground.
    Sky.Direct=FRotator(-Elev,Azimuth+180.,0.);
    const float Moonrise=1.f-FMath::SmoothStep(-10.f,2.1f,Elev);
    Sky.Satellite=FRotator(-FMath::Lerp(11.f,68.f,Moonrise*FMath::Clamp(.21f-Elev*.013f,0.f,1.f)),Azimuth-32.,0.);
    const float Radiant=FMath::SmoothStep(-8.f,2.f,Elev);
    Sky.Solar=Radiant*(6.11f+2.62f*High)*(1.f-Sky.Storm*.925f)*(1.f-.221f*Sky.Haze);
    Sky.Lunar=Moonrise*(.497f-.21f*Sky.Storm)+Sky.Flash*3.47f;
    auto Light=Mix(FLinearColor(1.f,.526f,.283f),FLinearColor(1.f,.955f,.912f),FMath::SmoothStep(2.f,26.f,Elev));
    Sky.Daylight=Mix(Light,FLinearColor(.793f,.883f,1.f),Sky.Storm*.746f);
    Sky.SkyLight=Mix(FLinearColor(.624f,.808f,1.f),FLinearColor(.995f,1.f,1.f),Day);
    Sky.CloudTint=Mix(FLinearColor(.987f,.989f,1.f),FLinearColor(.489f,.552f,.684f),Sky.Storm*.894f);
    Sky.Density=.00783f+.0167f*Sky.Haze+.0173f*Rain+.0057f*Sunset+.0067f*Night;
    Sky.Density+=.066f*FMath::SmoothStep(.698f,1.f,Sky.Haze)*(1.f-.41f*Rain);
    Sky.Atmosphere=Mix(FLinearColor(.794f,.967f,1.198f),FLinearColor(1.18f,.934f,.738f),Sunset*.84f);
    Sky.Atmosphere=Mix(Sky.Atmosphere,FLinearColor(.653f,.726f,.884f),Sky.Storm);
    const FLinearColor Dark(.006f,.0214f,.061f),Fair(.249f,.338f,.429f),Peach(.705f,.324f,.168f);
    Sky.Air=Mix(Dark,Fair,Day)+FLinearColor(.063f,.116f,.299f)*Blue;
    Sky.Air=Mix(Sky.Air,Peach,Sunset*.77f*(1.f-Sky.Storm));
    Sky.Air=Mix(Sky.Air,FLinearColor(.167f,.207f,.274f)*(.128f+.872f*Day),Sky.Storm*.862f);
    Sky.Air+=FLinearColor(.323f,.435f,.613f)*Sky.Flash;
    Sky.Air.A=1.f;
    return Sky;
}

void FEquatorSky::Moonlight(const FVector& Direction,float Illuminated)
{
    // Keep soft urban fill after moonset. Blend toward the physical key
    // above the horizon without an instantaneous shadow direction change.
    const float Rise=FMath::SmoothStep(.019f,.317f,float(Direction.Z));
    const float Phase=FMath::Clamp(Illuminated,0.f,1.f);
    if (Rise>0.f)
        Satellite=FQuat::Slerp(Satellite.Quaternion(),(-Direction).Rotation().Quaternion(),Rise).Rotator();
    Lunar=FMath::Max(0.f,Lunar-Flash*3.47f)*(.707f+.293f*Rise*Phase)+Flash*3.47f;
}
