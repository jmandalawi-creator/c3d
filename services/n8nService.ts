import { WebhookResponse, GenerationParams } from '../types';

export const generateVariations = async (params: GenerationParams): Promise<WebhookResponse> => {
  const { workflow, prompt, variations, image, templateImage } = params;
  
  // Ensure URL is clean and trimmed
  const url = (workflow?.url || '').trim();

  if (!url) {
    throw new Error("Workflow URL is missing.");
  }

  try {
    let body: any;
    // We accept text/plain and */* to handle non-JSON responses gracefully
    const headers: Record<string, string> = {
      'Accept': 'application/json, text/plain, image/*, */*'
    };

    if ((workflow.type === 'image' || workflow.type === 'dual-image') && image) {
      const formData = new FormData();
      formData.append('file', image);
      
      // If we have a second template image (dual-image workflow)
      if (templateImage) {
        formData.append('template', templateImage);
      }

      // If Image to SVG, pass max colors (using the variations parameter)
      if (workflow.id === 'image-to-svg') {
        formData.append('max_colors', (variations || 16).toString());
      }
      
      // Always send prompt, even for custom workflows. 
      // n8n workflows often reference input keys (like {{ $json.prompt }}) 
      // and can fail if the key is missing, even if the value is generic.
      formData.append('prompt', prompt || 'Process Image');
      
      formData.append('timestamp', new Date().toISOString());
      
      body = formData;
    } else {
      headers['Content-Type'] = 'application/json';
      body = JSON.stringify({
        product_style: prompt,
        prompt: prompt, // Explicitly send standard 'prompt' key as well
        variations: variations || 3,
        timestamp: new Date().toISOString()
      });
    }

    const response = await fetch(url, {
      method: 'POST',
      headers: headers,
      body: body,
    });

    // Check for Binary Image Response (e.g. image/png, image/jpeg)
    const contentType = response.headers.get('content-type');
    if (contentType && contentType.toLowerCase().startsWith('image/')) {
      const blob = await response.blob();
      const base64DataUrl = await new Promise<string>((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => resolve(reader.result as string);
        reader.readAsDataURL(blob);
      });
      return { 
        message: "Success", 
        generated_image: base64DataUrl 
      };
    }

    // CRITICAL FIX: Always read as text first. 
    // Calling response.json() on an empty response throws "Unexpected end of JSON input".
    const text = await response.text();

    // Handle Server Errors (4xx, 5xx)
    if (!response.ok) {
       let errorMessage = text;
       
       // Try to parse n8n JSON error format: { "code": 0, "message": "..." }
       try {
         const jsonError = JSON.parse(text);
         if (jsonError.message) {
           errorMessage = jsonError.message;
           
           // Check for the specific "No Respond to Webhook node" error
           if (errorMessage.includes("No Respond to Webhook node")) {
             throw new Error(
               "MISSING NODE IN N8N WORKFLOW:\n\n" +
               "You have correctly set the Webhook to 'Using Respond to Webhook Node', BUT you are missing the actual node at the end of your graph.\n\n" +
               "HOW TO FIX:\n" +
               "1. Go to your n8n workflow canvas.\n" +
               "2. Add a new node called 'Respond to Webhook'.\n" +
               "3. Connect it to the output of your last node.\n" +
               "4. This node is required to send the data back to this app."
             );
           }
         }
       } catch (e: any) {
         // If we constructed a specific error above, rethrow it
         if (e.message && e.message.startsWith("MISSING NODE")) throw e;
       }

       // Fallback for other errors
       if (!errorMessage || errorMessage.trim() === '') {
         errorMessage = response.statusText;
       }
       
       throw new Error(`Server Error (${response.status}): ${errorMessage}`);
    }

    // Handle Empty 200 OK Responses
    if (!text || text.trim() === '') {
      return { message: "Success", details: "Workflow completed but returned no data." };
    }

    // Parse JSON Response
    try {
      return JSON.parse(text);
    } catch (e) {
      console.warn("Response was not JSON:", text);
      // If the response is not JSON (e.g., a direct URL string), return it wrapped
      return { 
        message: "Success", 
        data: text,
        // If it looks like a URL, treat it as one
        url: text.startsWith('http') ? text : undefined
      };
    }

  } catch (error: any) {
    console.error('Webhook Generation Error:', error);
    
    // Robust check for Network/CORS errors across browsers
    // Chrome: "Failed to fetch" (TypeError)
    // Firefox: "NetworkError when attempting to fetch resource." (TypeError)
    // Safari: "Load failed" (TypeError)
    const isNetworkError = 
      error.message === 'Failed to fetch' || 
      error.message.includes('NetworkError') ||
      error.message.includes('Load failed') ||
      error.name === 'TypeError';

    if (isNetworkError) {
      throw new Error(
        `Unable to Connect to n8n (CORS or Network Error).\n\n` +
        "This usually happens because the n8n Webhook blocks requests from this app.\n\n" +
        "FIX STEPS:\n" +
        "1. Open the n8n 'Webhook' node.\n" +
        "2. Set 'Allowed Origins (CORS)' to '*' (asterisk).\n" +
        "3. SAVE and EXECUTE the workflow again.\n\n" +
        "Also check: Workflow must be Active (green switch) if using production URL."
      );
    }
    
    throw error;
  }
};