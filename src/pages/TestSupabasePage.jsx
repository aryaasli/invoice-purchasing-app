import React, { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { CheckCircle, XCircle, AlertCircle } from 'lucide-react';

const TestSupabasePage = () => {
  const [status, setStatus] = useState({
    loading: true,
    urlValid: false,
    keyValid: false,
    connectionTest: false,
    error: null,
  });

  useEffect(() => {
    testConnection();
  }, []);

  const testConnection = async () => {
    setStatus(prev => ({ ...prev, loading: true }));

    // 1. Check environment variables
    const url = import.meta.env.VITE_SUPABASE_URL;
    const key = import.meta.env.VITE_SUPABASE_ANON_KEY;

    console.log('Supabase URL:', url);
    console.log('Supabase Key (first 20 chars):', key?.substring(0, 20));

    const urlValid = url && url.includes('supabase.co');
    const keyValid = key && key.startsWith('eyJ'); // JWT format

    // 2. Test connection
    let connectionTest = false;
    let error = null;

    try {
      const { data, error: testError } = await supabase.auth.getSession();
      
      if (testError) {
        error = testError.message;
        console.error('Connection test error:', testError);
      } else {
        connectionTest = true;
        console.log('Connection test success:', data);
      }
    } catch (err) {
      error = err.message;
      console.error('Connection test failed:', err);
    }

    setStatus({
      loading: false,
      urlValid,
      keyValid,
      connectionTest,
      error,
    });
  };

  const StatusItem = ({ label, value, isValid }) => (
    <div className="flex items-center justify-between p-4 border-b border-slate-200 last:border-b-0">
      <span className="text-sm font-medium text-slate-700">{label}</span>
      <div className="flex items-center gap-2">
        {isValid ? (
          <CheckCircle className="w-5 h-5 text-emerald-600" strokeWidth={1.5} />
        ) : (
          <XCircle className="w-5 h-5 text-rose-600" strokeWidth={1.5} />
        )}
        <span className={`text-sm font-medium ${isValid ? 'text-emerald-600' : 'text-rose-600'}`}>
          {isValid ? 'Valid' : 'Invalid'}
        </span>
      </div>
    </div>
  );

  if (status.loading) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="text-center">
          <div className="animate-spin w-8 h-8 border-4 border-slate-900 border-t-transparent rounded-full mx-auto mb-4"></div>
          <p className="text-sm text-slate-600">Testing Supabase connection...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold text-slate-900 mb-2">Supabase Connection Test</h1>
          <p className="text-sm text-slate-500">Check if your Supabase configuration is correct</p>
        </div>

        <div className="bg-white rounded-lg border border-slate-200 overflow-hidden mb-6">
          <StatusItem
            label="Supabase URL"
            value={import.meta.env.VITE_SUPABASE_URL}
            isValid={status.urlValid}
          />
          <StatusItem
            label="Supabase Anon Key"
            value={import.meta.env.VITE_SUPABASE_ANON_KEY}
            isValid={status.keyValid}
          />
          <StatusItem
            label="Connection Test"
            value="API Call"
            isValid={status.connectionTest}
          />
        </div>

        {status.error && (
          <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 mb-6">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-rose-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-rose-900">Connection Error</p>
                <p className="text-sm text-rose-700 mt-1">{status.error}</p>
              </div>
            </div>
          </div>
        )}

        {!status.urlValid && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-amber-900">Invalid Supabase URL</p>
                <p className="text-sm text-amber-700 mt-1">
                  Your VITE_SUPABASE_URL in .env file is not valid. It should look like:
                </p>
                <code className="block mt-2 p-2 bg-amber-100 rounded text-xs">
                  https://xxxxx.supabase.co
                </code>
              </div>
            </div>
          </div>
        )}

        {!status.keyValid && (
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 mb-4">
            <div className="flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-amber-900">Invalid Supabase Anon Key</p>
                <p className="text-sm text-amber-700 mt-1">
                  Your VITE_SUPABASE_ANON_KEY in .env file is not valid. It should:
                </p>
                <ul className="list-disc list-inside mt-2 text-sm text-amber-700 space-y-1">
                  <li>Start with "eyJ" (JWT format)</li>
                  <li>Be very long (200+ characters)</li>
                  <li>Come from Supabase Dashboard → Settings → API</li>
                </ul>
              </div>
            </div>
          </div>
        )}

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" strokeWidth={1.5} />
            <div>
              <p className="text-sm font-medium text-blue-900">How to Get Correct Values</p>
              <ol className="list-decimal list-inside mt-2 text-sm text-blue-700 space-y-2">
                <li>Go to Supabase Dashboard: https://app.supabase.com</li>
                <li>Select your project</li>
                <li>Go to Settings → API</li>
                <li>Copy "Project URL" to VITE_SUPABASE_URL</li>
                <li>Copy "anon public" key to VITE_SUPABASE_ANON_KEY</li>
                <li>Restart dev server: npm run dev</li>
              </ol>
            </div>
          </div>
        </div>

        <div className="mt-6 flex gap-3">
          <button
            onClick={testConnection}
            className="px-4 py-2 bg-slate-900 text-white text-sm font-medium rounded-lg hover:bg-slate-800 transition-colors"
          >
            Test Again
          </button>
          <a
            href="https://app.supabase.com"
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 bg-white text-slate-700 text-sm font-medium border border-slate-200 rounded-lg hover:bg-slate-50 transition-colors"
          >
            Open Supabase Dashboard
          </a>
        </div>
      </div>
    </div>
  );
};

export default TestSupabasePage;
