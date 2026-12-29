'use client';

import {useState,useEffect,useRef} from 'react';
import {getBrowserClient} from '../lib/supabase';

type OwnFollowup={
    available:boolean;
    role?:'customer'|'worker';
    submitted?:boolean;
    completed?:boolean|null;
    reason?:string|null;
};

type Props={
    bookingId:string;
    role:'customer'|'worker';
};

export default function JobWatchFollowup({bookingId,role}:Props){
    const [current,setCurrent]=useState<OwnFollowup|null>(null);
    const [expanded,setExpanded]=useState(false);
    const [outcome,setOutcome]=useState('');
    const [reason,setReason]=useState('');
    const [busy,setBusy]=useState(false);
    const [error,setError]=useState('');
    const [loaded,setLoaded]=useState(false);
    const locked=useRef(false);

    const worker=role==='worker';
    const container=worker?'job-notes':'cbox';
    const buttons=worker?'job-acts':'bkacts';
    const primary=worker?'jbtn jbtn-accept':'btn bp';
    const secondary=worker?'jbtn jbtn-reject':'btn bo';

    useEffect(()=>{
        let active=true;
        setCurrent(null);
        setLoaded(false);
        setExpanded(false);
        setOutcome('');
        setReason('');
        setError('');

        async function load(){
            try{
                const result=await getBrowserClient().rpc(
                    'qf_my_job_watch_followup',
                    {p_booking_id:bookingId}
                );

                if(result.error)throw result.error;

                if(active){
                    setCurrent(result.data as OwnFollowup);
                    setLoaded(true);
                }
            }catch{
                if(active){
                    setLoaded(true);
                    setError('Unable to load service follow-up.');
                }
            }
        }

        void load();

        return ()=>{active=false;};
    },[bookingId,role]);

    async function submit(){
        if(locked.current||current?.submitted)return;

        const explanation=reason.trim();

        if(!['yes','no'].includes(outcome)||
            explanation.length<5||explanation.length>500){
            setError('Select an outcome and enter a valid explanation.');
            return;
        }

        locked.current=true;
        setBusy(true);
        setError('');

        try{
            const result=await getBrowserClient().rpc(
                'qf_submit_job_watch_followup',
                {
                    p_booking_id:bookingId,
                    p_service_completed:outcome==='yes',
                    p_reason:explanation
                }
            );

            if(result.error)throw result.error;

            if(!result.data?.success)
                throw Error('Unable to submit response.');

            setCurrent(previous=>({
                ...previous,
                available:true,
                submitted:true,
                completed:outcome==='yes',
                reason:explanation
            }));

            setExpanded(false);

        }catch(e){
            setError(
                e instanceof Error?e.message:
                e&&typeof e==='object'&&'message'in e?
                    String(e.message):
                    'Unable to submit response.'
            );
        }finally{
            locked.current=false;
            setBusy(false);
        }
    }

    if(!loaded)return null;

    if(error&&!current)
        return <p role="alert">{error}</p>;

    if(!current?.available)return null;

    if(current.submitted){
        return <div className={container}>
            <strong>Service follow-up</strong>
            <p>Your private response has been submitted.</p>
        </div>;
    }

    return <div className={container}>
        <strong>Service follow-up</strong>
        <p>Confirm whether the service was completed despite the cancellation.</p>

        {!expanded?
            <div className={buttons}>
                <button type="button" className={primary}
                    onClick={()=>setExpanded(true)}>
                    Confirm service outcome
                </button>
            </div>
            :
            <>
                <label htmlFor={role+'Outcome-'+bookingId}>
                    Service outcome
                </label>

                <select
                    id={role+'Outcome-'+bookingId}
                    className="negotiation-input"
                    value={outcome}
                    disabled={busy}
                    onChange={e=>setOutcome(e.currentTarget.value)}>
                    <option value="">Select an answer</option>
                    <option value="yes">Yes, service was completed</option>
                    <option value="no">No, service was not completed</option>
                </select>

                <label htmlFor={role+'FollowupReason-'+bookingId}>
                    Explain what happened
                </label>

                <textarea
                    id={role+'FollowupReason-'+bookingId}
                    className="negotiation-input"
                    value={reason}
                    rows={3}
                    minLength={5}
                    maxLength={500}
                    disabled={busy}
                    onChange={e=>setReason(e.currentTarget.value)}/>

                <p>Your response is private and will only be reviewed by authorized admins.</p>

                {error&&<p role="alert">{error}</p>}

                <div className={buttons}>
                    <button type="button" className={secondary}
                        disabled={busy}
                        onClick={()=>setExpanded(false)}>
                        Close
                    </button>

                    <button type="button" className={primary}
                        disabled={busy||!outcome||reason.trim().length<5}
                        onClick={()=>void submit()}>
                        {busy?'Submitting...':'Submit Response'}
                    </button>
                </div>
            </>
        }
    </div>;
}