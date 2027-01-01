
'use client';

import {useEffect} from 'react';
import {getBrowserClient} from '../../lib/supabase';

export function useCustomerAlerts(userId:string){
    useEffect(()=>{
        let alive=true;
        let audio:AudioContext|null=null;

        const seen=new Set<string>();
        const statuses=new Map<string,string>();

        try{
            const saved=JSON.parse(
                sessionStorage.getItem('qf-customer-sounds:'+userId)||'[]'
            );

            if(Array.isArray(saved))
                for(const key of saved)
                    if(typeof key==='string')seen.add(key);
        }catch{}

        function unlock(event:Event){
            if(!event.isTrusted)return;
   if(navigator.userActivation && !navigator.userActivation.isActive)return;

            try{
                if(!audio){
                    const Audio=window.AudioContext||
                        (window as Window&{
                            webkitAudioContext?:typeof AudioContext
                        }).webkitAudioContext;

                    if(Audio)audio=new Audio();
                }

                if(audio?.state==='suspended')
                    void audio.resume().catch(()=>{});
            }catch{}
        }

        for(const event of ['click','keydown','touchend'])
            document.addEventListener(event,unlock,{
                capture:true,passive:true
            });

        function sound(key:string){
            if(!alive||seen.has(key)||
                !audio||audio.state!=='running')return;

            seen.add(key);

            try{
                sessionStorage.setItem(
                    'qf-customer-sounds:'+userId,
                    JSON.stringify([...seen].slice(-300))
                );

                const start=audio.currentTime+.005;

                for(const [hz,delay,duration,volume] of [
                    [660,0,.085,.075],
                    [990,.105,.12,.075]
                ]){
                    const oscillator=audio.createOscillator();
                    const gain=audio.createGain();
                    const t=start+delay;

                    oscillator.type='sine';
                    oscillator.frequency.value=hz;

                    gain.gain.setValueAtTime(.0001,t);
                    gain.gain.exponentialRampToValueAtTime(volume,t+.008);
                    gain.gain.exponentialRampToValueAtTime(
                        .0001,t+duration-.005
                    );

                    oscillator.connect(gain);
                    gain.connect(audio.destination);

                    oscillator.onended=()=>{
                        oscillator.disconnect();
                        gain.disconnect();
                    };

                    oscillator.start(t);
                    oscillator.stop(t+duration);
                }
            }catch{}
        }

        function bookingConfirmed(event:Event){
            const detail=(event as CustomEvent<{bookingId?:string;userId?:string}>).detail;
            if(detail?.userId!==userId||!detail.bookingId)return;
            sound('booking-confirmed:'+detail.bookingId);
        }

        window.addEventListener('qf:booking-confirmed',bookingConfirmed);

        const sb=getBrowserClient();

        const channel=sb.channel(
            'customer-alerts-'+userId+'-'+Date.now()
        ).on('postgres_changes',{
            event:'INSERT',schema:'public',
            table:'quote_negotiation_history'
        },payload=>{
            const row=payload.new;

            if(!alive||row.sender_role!=='worker'||
                !row.id||![
                    'initial_quote','updated_quote','revised_quote',
                    'offer_accepted','offer_declined','quote_withdrawn'
                ].includes(row.action))return;

            // The existing RLS policy determines which history rows
            // may be delivered to the authenticated customer.
            sound('negotiation:'+String(row.id));

        }).on('postgres_changes',{
            event:'UPDATE',schema:'public',table:'bookings',
            filter:'user_id=eq.'+userId
        },payload=>{
            const row=payload.new;

            if(!alive||row.user_id!==userId)return;

            const id=String(row.id);
            const status=String(row.status);
            const previous=statuses.get(id)||
                (payload.old.status?String(payload.old.status):null);

            statuses.set(id,status);

            if(!previous||previous===status)return;

            const messages:Record<string,string>={
                Accepted:'Professional Assigned!',
                Arrived:'Professional Has Arrived',
                Completed:'Job Completed'
            };

            if(!messages[status])return;

            sound('booking:'+id+':'+status);

            if(document.hidden&&'Notification' in window&&
                Notification.permission==='granted'){
                try{
                    new Notification(messages[status],{
                        body:'Open QuickFix to view your booking.',
                        silent:true,
                        tag:'qf-booking-'+id
                    });
                }catch{}
            }
        }).subscribe();

        async function initial(){
            try{
                const result=await sb.from('bookings')
                    .select('id,status')
                    .eq('user_id',userId)
                    .in('status',[
                        'Pending','Accepted','Confirmed',
                        'Worker on Way','Arrived','Scheduled'
                    ]);

                if(alive&&!result.error){
                    for(const row of result.data||[])
                        if(!statuses.has(String(row.id)))
                            statuses.set(String(row.id),String(row.status));
                }
            }catch{}
        }

        void initial();

        return ()=>{
            alive=false;
            window.removeEventListener('qf:booking-confirmed',bookingConfirmed);

            void sb.removeChannel(channel);

            for(const event of ['click','keydown','touchend'])
                document.removeEventListener(event,unlock,true);

            if(audio&&audio.state!=='closed')
                void audio.close().catch(()=>{});
        };
    },[userId]);
}
