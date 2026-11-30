import { revalidateTag, revalidatePath } from 'next/cache';
import { NextResponse } from 'next/server';

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const tag = searchParams.get('tag');
    const path = searchParams.get('path');

    if (tag) {
      revalidateTag(tag);
    }
    if (path) {
      revalidatePath(path);
    }

    // Default: flush products and layout
    revalidateTag('products');
    revalidatePath('/shop', 'layout');
    revalidatePath('/shop/graphic-kits', 'layout');

    return NextResponse.json({ 
      revalidated: true, 
      message: 'Cache successfully cleared', 
      timestamp: new Date().toISOString() 
    });
  } catch (err: any) {
    return NextResponse.json({ revalidated: false, error: err.message }, { status: 500 });
  }
}
