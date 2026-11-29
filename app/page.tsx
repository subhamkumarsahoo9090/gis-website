"use client";

import dynamic from "next/dynamic";
import { useState, useEffect } from "react";
import { useAuth } from "@/context/contextProvider";
import { Sidebar } from "@/components/Sidebar";
import { Header } from "@/components/Header";
import { Toolbar } from "@/components/Toolbar";
import { pitService, Pit } from "@/services/pit.service";
import { ManHoleApiResponse } from "@/types/manhole";
import { manholeService } from "@/services/manhole.service";
import { ofcService } from "@/services/ofc.service";
import { trenchService } from "@/services/trench.service";
import { couplerService } from "@/services/coupler.service";
import { TrenchApiResponse, Trench } from "@/types/trench";
import { OFC } from "@/types/ofc";
import { showSuccessToast, showErrorToast, showLoadingToast, dismissToast } from "@/utils/toast";
import { pitCoordinatesService } from "@/services/pitCoordinates.service";
import { blowingManholesService } from "@/services/blowingManholes.service";
import { rackService, Rack } from "@/services/rack.service";
import { geoLayerService } from "@/services/geoLayer.service";



const MapView = dynamic(() => import("@/components/MapView"), {
  ssr: false,
  loading: () => (
    <div className="flex items-center justify-center h-full bg-gray-50">
      <div className="text-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600 mx-auto mb-2"></div>
        <p className="text-sm text-gray-600">Loading map...</p>
      </div>
    </div>
  ),
});

function HomeContent() {
  const [pitData, setPitData] = useState<Pit[]>([]);
  const [manholeData, setManholeData] = useState<any>({ success: false, count: 0, data: [] });
  const [ofcData, setOfcData] = useState<OFC[]>([]);
  const [trenchData, setTrenchData] = useState<Trench[]>([]);
  const [couplerData, setCouplerData] = useState<any[]>([]);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [pitCoordinate, setPitCoordinate] = useState<any[]>([]);
  const [blowingManholes, setBlowingManholes] = useState<any[]>([]);
  const [rackData, setRackData] = useState<Rack[]>([]);
  const [poleData, setPoleData] = useState<any[]>([]);
  const [spanData, setSpanData] = useState<any[]>([]);
  const [fdpaData, setFdpaData] = useState<any[]>([]);
  const [networkAssets, setNetworkAssets] = useState<any[]>([]);
  const [landbaseData, setLandbaseData] = useState<any[]>([]);
  const { pitUpdateFlag, manholeUpdateFlag, ofcUpdateFlag, trenchUpdateFlag, couplerUpdateFlag, pitCoordinateUpdateFlag, blowingManholesUpdateFlag } = useAuth();
  useEffect(() => {
    const fetchPits = async () => {
      try {
        const response = await pitService.getPits();
   
        let res=response.data.map((item: any) => {
          return {
            ...item,
            latitude: parseFloat(item.latitude.$numberDecimal),
            longitude: parseFloat(item.longitude.$numberDecimal)
          }
        })
        setPitData(res);
        // showSuccessToast('Pit data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load pit data.');
        console.error('Error fetching pit data:', error);
      }
    };

    fetchPits();
  }, [pitUpdateFlag]);


  useEffect(() => {

    const fetchAllManHoles = async () => {
      try {
        const response = await manholeService.getAllManHoles()
        let res=response.data.data.map((item: any) => {
          return {
            ...item,
            pit: {...item.pit,latitude: parseFloat(item.pit.latitude.$numberDecimal), longitude: parseFloat(item.pit.longitude.$numberDecimal)},
          }
        })
        setManholeData(res);

        // showSuccessToast('Manhole data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load manhole data.');
        console.error('Error fetching manhole data:', error);
      }
    }

    fetchAllManHoles();
  }, [manholeUpdateFlag]);


  useEffect(() => {

    const fetchAllOFCs = async () => {
      try {
        const response = await ofcService.getAllOFCs();
             let res= response.data.data.map((item:any)=>{
              return({
                ...item,
                endManholePit: item.endManholePit ? {
                  ...item.endManholePit,
                  latitude: parseFloat(item.endManholePit.latitude.$numberDecimal), 
                  longitude: parseFloat(item.endManholePit.longitude.$numberDecimal)
                } : null,
                startManholePit: item.startManholePit ? {
                  ...item.startManholePit,
                  latitude: parseFloat(item.startManholePit.latitude.$numberDecimal), 
                  longitude: parseFloat(item.startManholePit.longitude.$numberDecimal)
                } : null
              })
             })
        setOfcData(res);
        // showSuccessToast('OFC data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load OFC data.');
        console.error('Error fetching OFC data:', error);
      }
    }


    fetchAllOFCs();
  }, [ofcUpdateFlag]);

  useEffect(() => {

    const fetchAllTrenches = async () => {
      try {
        const response = await trenchService.getAllTrenches();
        const res=response.data.data.map((item: any) => {
          return {
            ...item,
            startPit: {...item.startPit,latitude: parseFloat(item.startPit.latitude.$numberDecimal), longitude: parseFloat(item.startPit.longitude.$numberDecimal)},
            endPit: {...item.endPit,latitude: parseFloat(item.endPit.latitude.$numberDecimal), longitude: parseFloat(item.endPit.longitude.$numberDecimal)},
              coordinates: item.coordinates.map((coord: any) => ({latitude: parseFloat(coord.latitude.$numberDecimal), longitude: parseFloat(coord.longitude.$numberDecimal)}))
          }
        })
        setTrenchData(res);
        // showSuccessToast('Trench data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load trench data.');
        console.error('Error fetching trench data:', error);
      }
    }


    fetchAllTrenches();
  }, [trenchUpdateFlag]);

  useEffect(() => {

    const fetchAllCouplers = async () => {
      try {
        const response = await couplerService.getAllCouplers();
        let res=response.data.data.map((item: any) => {
          return {
            ...item,
            pit: {...item.pit,latitude: parseFloat(item.pit.latitude.$numberDecimal), longitude: parseFloat(item.pit.longitude.$numberDecimal)},
          }
        })
        setCouplerData(res);
        // showSuccessToast('Coupler data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load coupler data.');
        console.error('Error fetching coupler data:', error);
      }
    }
    fetchAllCouplers();
  }, [couplerUpdateFlag]);


  useEffect(() => {

    const fetchAllPitCoordinate = async () => {
      try {
        const response = await pitCoordinatesService.getAllPitCoordinate();
        let res=response.data.data.map((item: any) => {
          return {
            ...item,
            latitude: parseFloat(item.latitude.$numberDecimal),
            longitude: parseFloat(item.longitude.$numberDecimal),
            prevCoordinate: item.prevCoordinate ? {
              ...item.prevCoordinate,
              latitude: parseFloat(item.prevCoordinate.latitude.$numberDecimal), 
              longitude: parseFloat(item.prevCoordinate.longitude.$numberDecimal)
            } : null,
            nextCoordinate: item.nextCoordinate ? {
              ...item.nextCoordinate,
              latitude: parseFloat(item.nextCoordinate.latitude.$numberDecimal), 
              longitude: parseFloat(item.nextCoordinate.longitude.$numberDecimal)
            } : null,
          }
        })

        setPitCoordinate(res);
        // showSuccessToast('Pit coordinate data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load pit coordinate data.');
        console.error('Error fetching pit coordinate data:', error);
      }
    }
    fetchAllPitCoordinate();
  }, [pitCoordinateUpdateFlag]);

  useEffect(() => {

    const fetchAllBlowingManholes = async () => {
      try {
        const response = await blowingManholesService.getAllBlowingManholes();
        let res=response.data.map((item:any)=>{
          return({...item,latitude: parseFloat(item.latitude.$numberDecimal), longitude: parseFloat(item.longitude.$numberDecimal)})
        })
        setBlowingManholes(res);
        // showSuccessToast('Blowing manhole data loaded successfully!');
      } catch (error) {
        showErrorToast('Failed to load blowing manhole data.');
        console.error('Error fetching blowing manhole data:', error);
      }
    }
    fetchAllBlowingManholes();
  }, [blowingManholesUpdateFlag]);

  useEffect(() => {
    rackService
      .getRacks()
      .then(setRackData)
      .catch((error) => {
        showErrorToast('Failed to load rack data.');
        console.error('Error fetching rack data:', error);
      });
  }, []);

  useEffect(() => {
    const load = (label: string, request: Promise<any[]>, setter: (rows: any[]) => void) =>
      request
        .then(setter)
        .catch((error) => {
          showErrorToast(`Failed to load ${label} data.`);
          console.error(`Error fetching ${label} data:`, error);
        });
    load("pole", geoLayerService.getPoles(), setPoleData);
    load("span", geoLayerService.getSpans(), setSpanData);
    load("FDP", geoLayerService.getFdpa(), setFdpaData);
    load("network asset", geoLayerService.getNetworkAssets(), setNetworkAssets);
    load("landbase", geoLayerService.getLandbases(), setLandbaseData);
  }, []);





  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <Header />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar isOpen={isSidebarOpen} />
        <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
          <Toolbar onToggleSidebar={toggleSidebar} />
          <main className="flex-1 relative h-full overflow-hidden">
            <MapView
              pitData={pitData}
              manholeData={manholeData}
              ofcData={ofcData}
              trenchData={trenchData}
              couplerData={couplerData}
              pitCoordinate={pitCoordinate}
              blowingManholes={blowingManholes}
              rackData={rackData}
              poleData={poleData}
              spanData={spanData}
              fdpaData={fdpaData}
              networkAssets={networkAssets}
              landbaseData={landbaseData}
            />
          </main>
        </div>
      </div>
    </div>
  );
}

export default function Home() {
  return <HomeContent />;
}
